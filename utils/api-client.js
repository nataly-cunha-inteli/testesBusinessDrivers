const axios = require('axios');
const config = require('./config');
require('dotenv').config();

/**
 * Cliente HTTP para comunicação com a API ASIS.
 * Documentação: Implementa os contratos de chamada para DN1 e DN2.
 */
class ApiClient {
  constructor() {
    this.uploadURL = process.env.API_UPLOAD_URL || config.upload.baseUrl;
    this.coreURL = process.env.API_CORE_URL || config.core.baseUrl;
    this.resultadoURL = process.env.API_RESULTADO_URL || config.resultado.baseUrl;
    this.appKey = config.auth.appKey;
    this.accountKey = config.auth.accountKey;
    this.timeout = config.timeout;

    // Clientes Axios por microserviço
    this.uploadClient = this.createClient(this.uploadURL);
    this.coreClient = this.createClient(this.coreURL);
    this.resultadoClient = this.createClient(this.resultadoURL);

    // Anexa interceptores para log e rastreabilidade
    this.attachInterceptors(this.uploadClient, 'UPLOAD');
    this.attachInterceptors(this.coreClient, 'CORE');
    this.attachInterceptors(this.resultadoClient, 'RESULTADO');
  }

  /**
   * Cria um cliente axios autenticado.
   * @param {string} baseURL
   * @returns {import('axios').AxiosInstance}
   */
  createClient(baseURL) {
    return axios.create({
      baseURL,
      timeout: this.timeout,
      headers: {
        'app-key': this.appKey,
        'account-key': this.accountKey
      }
    });
  }

  /**
   * Registra interceptores de request/response para rastreabilidade.
   * @param {import('axios').AxiosInstance} client
   * @param {string} serviceName
   */
  attachInterceptors(client, serviceName) {
    client.interceptors.request.use(
      (config) => {
        console.log(`[${serviceName} Request] ${config.method.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error(`[${serviceName} Request Error]`, error.message);
        return Promise.reject(error);
      }
    );

    client.interceptors.response.use(
      (response) => {
        console.log(`[${serviceName} Response] ${response.status} - ${response.config.url}`);
        return response;
      },
      (error) => {
        if (error.response) {
          console.error(`[${serviceName} Response Error] ${error.response.status}`, error.response.data);
        } else {
          console.error(`[${serviceName} Response Error]`, error.message);
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * DN1: Realiza upload de arquivo fiscal via multipart/form-data.
   * Interface: POST /upload
   * Contrato: Deve retornar processoId e arquivoId válidos.
   * 
   * @param {Buffer} fileBuffer
   * @param {string} fileName
   * @param {string|null} contentType
   * @returns {Promise<import('axios').AxiosResponse>}
   */
  async uploadArquivoFiscal(fileBuffer, fileName, contentType = null) {
    const FormData = require('form-data');
    const formData = new FormData();

    const options = { filename: fileName };
    if (contentType) {
      options.contentType = contentType;
    }

    formData.append('file', fileBuffer, options);

    return this.uploadClient.post('/upload', formData, {
      headers: {
        ...formData.getHeaders()
      }
    });
  }

  /**
   * DN2: Consulta processo por ID.
   * Interface: GET /processo/{id}
   * Contrato: Retorna dados do processo incluindo status.
   * 
   * @param {string|number} processoId
   * @returns {Promise<import('axios').AxiosResponse>}
   */
  async consultarProcesso(processoId) {
    return this.coreClient.get(`/processo/${processoId}`);
  }

  /**
   * DN2: Consulta resultados de auditoria por processoId.
   * Interface: GET /resultado/processo/{id}
   * Contrato: Deve retornar array de resultados sintéticos.
   * 
   * @param {string|number} processoId
   * @returns {Promise<import('axios').AxiosResponse>}
   */
  async consultarResultadoProcesso(processoId) {
    return this.resultadoClient.get(`/resultado/processo/${processoId}`);
  }

  /**
   * DN2: Aguarda processo atingir status final com polling.
   * Estratégia: Consulta periódica até status final ou timeout.
   * 
   * @param {string|number} processoId
   * @param {number} maxTime Timeout em ms
   * @param {number} interval Intervalo entre consultas em ms
   * @returns {Promise<Object|null>} Dados do processo finalizado ou null se timeout
   */
  async aguardarProcessoFinalizado(processoId, maxTime = config.dn2.pollTimeout, interval = config.dn2.pollInterval) {
    const deadline = Date.now() + maxTime;
    
    while (Date.now() < deadline) {
      try {
        const response = await this.consultarProcesso(processoId);
        
        if (response.status === 200) {
          const status = String(
            response.data.status ?? 
            response.data.statusProcesso ?? 
            response.data.situacao ?? 
            ''
          ).trim().toUpperCase();
          
          if (config.dn2.statusFinal.includes(status)) {
            console.log(`   ✓ Processo ${processoId} finalizado com status: ${status}`);
            return response.data;
          }
        }
        
        await new Promise(resolve => setTimeout(resolve, interval));
      } catch (error) {
        console.error(`   ⚠️ Erro ao consultar processo ${processoId}:`, error.message);
        await new Promise(resolve => setTimeout(resolve, interval));
      }
    }
    
    console.warn(`   ⚠️ Timeout ao aguardar processo ${processoId} finalizar`);
    return null;
  }
}

module.exports = ApiClient;

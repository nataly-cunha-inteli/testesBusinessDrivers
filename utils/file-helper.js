const fs = require('fs');
const path = require('path');

/**
 * Helper para manipulação de arquivos e extração de dados.
 * Documentação: Centraliza lógica de validação de contratos da API.
 */
class FileHelper {
  /**
   * Carrega arquivo de teste da pasta test-data.
   * @param {string} fileName
   * @returns {Buffer}
   */
  static loadTestFile(fileName) {
    const filePath = path.join(__dirname, '..', 'test-data', fileName);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Arquivo de teste não encontrado: ${filePath}`);
    }
    return fs.readFileSync(filePath);
  }

  /**
   * DN1: Extrai processoIds da resposta de upload.
   * Contrato: API retorna {processos: [{id: xxx}]}
   * @param {Object} responseData
   * @returns {Array<string|number>}
   */
  static extractProcessoIds(responseData) {
    if (!responseData) return [];
    
    // Padrão ASIS: {processos: [{id: xxx}]}
    if (responseData.processos && Array.isArray(responseData.processos)) {
      return responseData.processos
        .map(p => p.id)
        .filter(id => id !== null && id !== undefined);
    }
    
    return [];
  }

  /**
   * DN1: Extrai arquivoId da resposta de upload.
   * Contrato: API retorna {processos: [{arquivoId: xxx}]} ou {arquivoId: xxx}
   * @param {Object} responseData
   * @returns {string|number|null}
   */
  static extractArquivoId(responseData) {
    if (!responseData) return null;
    
    // Caso 1: arquivoId no root
    if (responseData.arquivoId) return responseData.arquivoId;
    
    // Caso 2: arquivoId dentro do primeiro processo
    if (responseData.processos && Array.isArray(responseData.processos) && responseData.processos.length > 0) {
      return responseData.processos[0].arquivoId || null;
    }
    
    return null;
  }

  /**
   * DN2: Extrai resultados da resposta de consulta.
   * Contrato: API pode retornar array direto ou {resultados: [...]}
   * @param {Object|Array} resultadoData
   * @returns {Array}
   */
  static extractResultados(resultadoData) {
    if (!resultadoData) return [];
    
    // Caso 1: Array direto
    if (Array.isArray(resultadoData)) return resultadoData;
    
    // Caso 2: {resultados: [...]}
    if (resultadoData.resultados && Array.isArray(resultadoData.resultados)) {
      return resultadoData.resultados;
    }
    
    // Caso 3: {data: [...]}
    if (resultadoData.data && Array.isArray(resultadoData.data)) {
      return resultadoData.data;
    }
    
    // Caso 4: Objeto único (resultado sintético ou analítico)
    if (resultadoData.resultadoSintetico || resultadoData.resultadoAnalitico) {
      return [resultadoData];
    }
    
    return [];
  }

  /**
   * DN2: Verifica se status indica processo finalizado.
   * @param {Object} processoData
   * @returns {boolean}
   */
  static isStatusFinal(processoData) {
    if (!processoData) return false;
    
    const config = require('./config');
    const status = String(
      processoData.status ?? 
      processoData.statusProcesso ?? 
      processoData.situacao ?? 
      ''
    ).trim().toUpperCase();
    
    return config.dn2.statusFinal.includes(status);
  }

  /**
   * Salva evidência de teste em JSON.
   * @param {string} testName
   * @param {Object} evidence
   */
  static saveEvidence(testName, evidence) {
    const evidenceDir = path.join(__dirname, '..', 'reports', 'evidence');
    
    if (!fs.existsSync(evidenceDir)) {
      fs.mkdirSync(evidenceDir, { recursive: true });
    }
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `${testName}-${timestamp}.json`;
    const filePath = path.join(evidenceDir, fileName);
    
    fs.writeFileSync(filePath, JSON.stringify(evidence, null, 2), 'utf8');
    console.log(`📄 Evidência salva: ${filePath}`);
  }

  /**
   * Cria arquivo de teste inválido dinamicamente.
   * @param {string} type Tipo de invalidade
   * @returns {Buffer}
   */
  static createInvalidFile(type = 'empty') {
    switch (type) {
      case 'empty':
        return Buffer.from('');
      case 'invalid-structure':
        return Buffer.from('DADOS INVÁLIDOS PARA SPED');
      case 'wrong-format':
        return Buffer.from('{"json": "but not sped"}');
      default:
        return Buffer.from('');
    }
  }
}

module.exports = FileHelper;

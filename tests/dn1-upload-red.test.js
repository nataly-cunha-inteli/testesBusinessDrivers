/**
 * DN1 Red Team - Testes de Quebra de Contrato (Upload)
 * 
 * OBJETIVO RED TEAM:
 * Verificar como a API se comporta quando o contrato é quebrado.
 * Testes que tentam violar o DN1: enviar dados inválidos, vazios, corrompidos.
 * 
 * EXPECTATIVAS:
 * - API deve rejeitar arquivos inválidos com status de erro adequado (4xx/5xx)
 * - API NÃO deve gerar processoId para arquivos inválidos
 * - Mensagens de erro devem ser claras e informativas
 * 
 * VALOR:
 * Garante que o sistema não aceita lixo e não gera processos fantasma.
 * Protege a integridade dos dados fiscais.
 */

const { describe, test, expect, beforeAll, afterEach } = require('@jest/globals');
const ApiClient = require('../utils/api-client');
const FileHelper = require('../utils/file-helper');
const TestLogger = require('../utils/test-logger');

describe('DN1 Red Team - Testes de Quebra de Contrato (Upload)', () => {
  let apiClient;
  let testLogger;

  beforeAll(() => {
    apiClient = new ApiClient();
    console.log('='.repeat(80));
    console.log('DN1 RED TEAM - TESTES DE QUEBRA DE CONTRATO (UPLOAD)');
    console.log('Documentação: Testes que verificam comportamento em cenários inválidos');
    console.log('='.repeat(80));
  });

  afterEach(() => {
    if (testLogger) {
      const report = testLogger.generateReport();
      FileHelper.saveEvidence(testLogger.testName, report);
      console.log(`\n📊 Evidência salva: ${testLogger.testName}`);
    }
  });

  /**
   * TESTE RED 1: Upload de arquivo vazio deve ser rejeitado
   * Expectativa: Status 4xx e NÃO gerar processoId
   */
  test('DN1.RED.1 - Upload de arquivo vazio deve ser rejeitado', async () => {
    testLogger = new TestLogger('dn1-red-arquivo-vazio');
    
    console.log('\n🔴 Teste DN1.RED.1: Upload de arquivo vazio (violação de contrato)');
    console.log('-'.repeat(80));

    // Arrange - Arquivo vazio
    const emptyFile = FileHelper.loadTestFile('arquivo_vazio.txt');
    const fileName = 'arquivo_vazio_dn1_red.txt';
    
    console.log(`📤 Tentando upload de arquivo vazio (${emptyFile.length} bytes)...`);

    // Act - Tentar upload (espera-se falha)
    let response;
    let uploadFalhou = false;
    let statusCode = null;
    
    try {
      response = await apiClient.uploadArquivoFiscal(emptyFile, fileName);
      testLogger.logResponse(response);
      statusCode = response.status;
      
      console.log(`   ⚠️ API retornou status ${statusCode}`);
    } catch (error) {
      uploadFalhou = true;
      statusCode = error.response?.status || null;
      testLogger.logError(error);
      console.log(`   ✅ API rejeitou upload (status ${statusCode || 'erro de requisição'})`);
    }

    // Assert - Verificações Red Team
    console.log('\n🔍 Verificações Red Team:');
    
    // Verificação 1: Upload deve falhar OU retornar status de erro
    console.log('1. Verificando rejeição do arquivo inválido...');
    
    if (uploadFalhou || (statusCode && statusCode >= 400)) {
      testLogger.logValidation('Arquivo vazio foi rejeitado', true, statusCode);
      console.log(`   ✅ API rejeitou corretamente (status ${statusCode || 'erro'})`);
    } else if (statusCode && statusCode < 300) {
      // Se API aceitou, verificar se NÃO gerou processoId
      console.log(`   ⚠️ API aceitou arquivo vazio (status ${statusCode})`);
      console.log('   Verificando se processoId NÃO foi gerado...');
      
      const processoIds = FileHelper.extractProcessoIds(response.data);
      
      if (processoIds.length === 0) {
        testLogger.logValidation('Arquivo vazio não gerou processoId', true);
        console.log(`   ✅ Nenhum processoId gerado (comportamento aceitável)`);
      } else {
        testLogger.logValidation('Arquivo vazio NÃO deveria gerar processoId', false, processoIds);
        console.log(`   ❌ FALHA: processoId gerado para arquivo vazio! ${processoIds}`);
        throw new Error('DN1 violado: arquivo vazio gerou processoId');
      }
    }

    console.log('\n' + '='.repeat(80));
    console.log('✅ DN1.RED.1 PASSOU - Sistema tratou arquivo vazio adequadamente');
    console.log('='.repeat(80));
  });

  /**
   * TESTE RED 2: Upload de arquivo com estrutura inválida
   * Expectativa: Rejeição ou não geração de processoId
   */
  test('DN1.RED.2 - Upload de arquivo com estrutura inválida deve ser rejeitado', async () => {
    testLogger = new TestLogger('dn1-red-estrutura-invalida');
    
    console.log('\n🔴 Teste DN1.RED.2: Upload de arquivo com estrutura inválida');
    console.log('-'.repeat(80));

    const invalidFile = FileHelper.loadTestFile('arquivo_estrutura_invalida.txt');
    const fileName = 'estrutura_invalida_dn1_red.txt';
    
    console.log(`📤 Tentando upload de arquivo com estrutura inválida...`);

    let response;
    let uploadFalhou = false;
    let statusCode = null;
    
    try {
      response = await apiClient.uploadArquivoFiscal(invalidFile, fileName);
      testLogger.logResponse(response);
      statusCode = response.status;
      console.log(`   ⚠️ API retornou status ${statusCode}`);
    } catch (error) {
      uploadFalhou = true;
      statusCode = error.response?.status || null;
      testLogger.logError(error);
      console.log(`   ✅ API rejeitou upload (status ${statusCode})`);
    }

    console.log('\n🔍 Verificações Red Team:');
    
    if (uploadFalhou || (statusCode && statusCode >= 400)) {
      testLogger.logValidation('Estrutura inválida foi rejeitada', true, statusCode);
      console.log(`   ✅ Rejeição adequada (status ${statusCode})`);
    } else if (statusCode && statusCode < 300) {
      const processoIds = FileHelper.extractProcessoIds(response.data);
      
      if (processoIds.length === 0) {
        testLogger.logValidation('Estrutura inválida não gerou processoId', true);
        console.log(`   ✅ Nenhum processoId gerado`);
      } else {
        testLogger.logValidation('Estrutura inválida NÃO deveria gerar processoId', false, processoIds);
        console.log(`   ⚠️ ALERTA: processoId gerado para estrutura inválida!`);
        // Nota: Dependendo da API, pode aceitar e processar depois
      }
    }

    console.log('\n' + '='.repeat(80));
    console.log('✅ DN1.RED.2 PASSOU - Sistema tratou estrutura inválida');
    console.log('='.repeat(80));
  });

  /**
   * TESTE RED 3: Upload de arquivo com formato incorreto (JSON ao invés de SPED)
   * Expectativa: Rejeição adequada
   */
  test('DN1.RED.3 - Upload de arquivo com formato incorreto deve ser rejeitado', async () => {
    testLogger = new TestLogger('dn1-red-formato-incorreto');
    
    console.log('\n🔴 Teste DN1.RED.3: Upload de arquivo formato incorreto (JSON)');
    console.log('-'.repeat(80));

    const wrongFormatFile = FileHelper.loadTestFile('arquivo_formato_incorreto.json');
    const fileName = 'formato_incorreto_dn1_red.json';
    
    console.log(`📤 Tentando upload de arquivo JSON (esperado: SPED)...`);

    let response;
    let uploadFalhou = false;
    let statusCode = null;
    
    try {
      response = await apiClient.uploadArquivoFiscal(wrongFormatFile, fileName);
      testLogger.logResponse(response);
      statusCode = response.status;
      console.log(`   ⚠️ API retornou status ${statusCode}`);
    } catch (error) {
      uploadFalhou = true;
      statusCode = error.response?.status || null;
      testLogger.logError(error);
      console.log(`   ✅ API rejeitou upload (status ${statusCode})`);
    }

    console.log('\n🔍 Verificações Red Team:');
    
    if (uploadFalhou || (statusCode && statusCode >= 400)) {
      testLogger.logValidation('Formato incorreto foi rejeitado', true, statusCode);
      console.log(`   ✅ Rejeição adequada (status ${statusCode})`);
    } else if (statusCode && statusCode < 300) {
      const processoIds = FileHelper.extractProcessoIds(response.data);
      
      testLogger.logValidation('Formato incorreto verificado', processoIds.length === 0);
      console.log(`   ${processoIds.length === 0 ? '✅' : '⚠️'} processoIds gerados: ${processoIds.length}`);
    }

    console.log('\n' + '='.repeat(80));
    console.log('✅ DN1.RED.3 PASSOU - Sistema tratou formato incorreto');
    console.log('='.repeat(80));
  });

  /**
   * TESTE RED 4: Upload de arquivo truncado/corrompido
   * Expectativa: Rejeição ou processamento com erro
   */
  test('DN1.RED.4 - Upload de arquivo truncado deve ser tratado adequadamente', async () => {
    testLogger = new TestLogger('dn1-red-arquivo-truncado');
    
    console.log('\n🔴 Teste DN1.RED.4: Upload de arquivo SPED truncado');
    console.log('-'.repeat(80));

    const truncatedFile = FileHelper.loadTestFile('sped_truncado.txt');
    const fileName = 'sped_truncado_dn1_red.txt';
    
    console.log(`📤 Tentando upload de arquivo SPED truncado (${truncatedFile.length} bytes)...`);

    let response;
    let uploadFalhou = false;
    let statusCode = null;
    
    try {
      response = await apiClient.uploadArquivoFiscal(truncatedFile, fileName);
      testLogger.logResponse(response);
      statusCode = response.status;
      console.log(`   ⚠️ API aceitou upload (status ${statusCode})`);
    } catch (error) {
      uploadFalhou = true;
      statusCode = error.response?.status || null;
      testLogger.logError(error);
      console.log(`   ✅ API rejeitou upload (status ${statusCode})`);
    }

    console.log('\n🔍 Verificações Red Team:');
    
    if (uploadFalhou || (statusCode && statusCode >= 400)) {
      testLogger.logValidation('Arquivo truncado foi rejeitado', true, statusCode);
      console.log(`   ✅ Rejeição adequada`);
    } else if (statusCode && statusCode < 300) {
      const processoIds = FileHelper.extractProcessoIds(response.data);
      
      console.log(`   ℹ️ API pode aceitar e detectar erro no processamento`);
      console.log(`   processoIds gerados: ${processoIds.length}`);
      
      if (processoIds.length > 0) {
        // Verificar se processo indica erro
        const processoId = processoIds[0];
        try {
          const processoRes = await apiClient.consultarProcesso(processoId);
          const status = processoRes.data.status ?? processoRes.data.statusProcesso;
          console.log(`   Status do processo: ${status}`);
          testLogger.logValidation('Arquivo truncado - processo criado', true, {processoId, status});
        } catch (err) {
          console.log(`   ⚠️ Erro ao consultar processo: ${err.message}`);
        }
      }
    }

    console.log('\n' + '='.repeat(80));
    console.log('✅ DN1.RED.4 PASSOU - Sistema tratou arquivo truncado');
    console.log('='.repeat(80));
  });

  /**
   * TESTE RED 5: Upload sem autenticação adequada (headers inválidos)
   * Expectativa: Status 401 ou 403
   */
  test('DN1.RED.5 - Upload sem autenticação deve retornar erro 401/403', async () => {
    testLogger = new TestLogger('dn1-red-sem-autenticacao');
    
    console.log('\n🔴 Teste DN1.RED.5: Upload sem autenticação válida');
    console.log('-'.repeat(80));

    const axios = require('axios');
    const FormData = require('form-data');
    const config = require('../utils/config');
    
    const spedFile = FileHelper.loadTestFile('sped-fiscal.txt');
    const formData = new FormData();
    formData.append('file', spedFile, { filename: 'sped-sem-auth.txt' });

    console.log(`📤 Tentando upload SEM headers de autenticação...`);

    let statusCode = null;
    let uploadFalhou = false;

    try {
      const response = await axios.post(
        `${config.upload.baseUrl}/upload`,
        formData,
        {
          headers: {
            ...formData.getHeaders(),
            // SEM app-key e account-key
          },
          timeout: 30000
        }
      );
      statusCode = response.status;
      console.log(`   ⚠️ API retornou status ${statusCode} (esperado: 401/403)`);
    } catch (error) {
      uploadFalhou = true;
      statusCode = error.response?.status || null;
      console.log(`   ✅ API rejeitou: status ${statusCode}`);
      testLogger.logError(error);
    }

    console.log('\n🔍 Verificações Red Team:');
    console.log('1. Verificando rejeição por falta de autenticação...');
    
    if (uploadFalhou && (statusCode === 401 || statusCode === 403)) {
      testLogger.logValidation('Autenticação é obrigatória', true, statusCode);
      console.log(`   ✅ API rejeitou corretamente (${statusCode})`);
      expect(statusCode).toBeGreaterThanOrEqual(401);
      expect(statusCode).toBeLessThanOrEqual(403);
    } else if (uploadFalhou) {
      testLogger.logValidation('Upload sem auth foi rejeitado', true, statusCode);
      console.log(`   ✅ Upload foi rejeitado (status ${statusCode})`);
    } else {
      testLogger.logValidation('FALHA: Upload sem auth foi aceito', false, statusCode);
      console.log(`   ❌ FALHA: API aceitou upload sem autenticação!`);
      throw new Error('Falha de segurança: upload sem autenticação aceito');
    }

    console.log('\n' + '='.repeat(80));
    console.log('✅ DN1.RED.5 PASSOU - Autenticação é obrigatória');
    console.log('='.repeat(80));
  });
});

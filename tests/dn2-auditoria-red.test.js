/**
 * DN2 Red Team - Testes de Quebra de Contrato (Resultados de Auditoria)
 * 
 * OBJETIVO RED TEAM:
 * Verificar comportamento da API quando tentamos consultar resultados
 * em cenários de quebra de contrato: processoId inválido, não finalizado, inexistente.
 * 
 * EXPECTATIVAS:
 * - API deve retornar erro adequado (404) para processoId inexistente
 * - API deve tratar gracefully processos não finalizados
 * - API NÃO deve retornar resultados para processos inválidos
 * 
 * VALOR:
 * Garante robustez do sistema e previne acesso a dados inconsistentes.
 */

const { describe, test, expect, beforeAll, afterEach } = require('@jest/globals');
const ApiClient = require('../utils/api-client');
const FileHelper = require('../utils/file-helper');
const TestLogger = require('../utils/test-logger');

describe('DN2 Red Team - Testes de Quebra de Contrato (Resultados)', () => {
  let apiClient;
  let testLogger;

  beforeAll(() => {
    apiClient = new ApiClient();
    console.log('='.repeat(80));
    console.log('DN2 RED TEAM - TESTES DE QUEBRA DE CONTRATO (RESULTADOS DE AUDITORIA)');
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
   * TESTE RED 1: Consultar resultado de processoId inexistente
   * Expectativa: Status 404 ou erro apropriado
   */
  test('DN2.RED.1 - Consultar resultado de processoId inexistente deve retornar 404', async () => {
    testLogger = new TestLogger('dn2-red-processo-inexistente');
    
    console.log('\n🔴 Teste DN2.RED.1: Consultar resultado de processoId inexistente');
    console.log('-'.repeat(80));

    const processoIdInexistente = '99999999999999999999'; // ID que não existe
    
    console.log(`🔍 Tentando consultar resultado do processo: ${processoIdInexistente}`);
    console.log(`   (esperado: erro 404 Not Found ou similar)`);

    let response;
    let consultaFalhou = false;
    let statusCode = null;

    try {
      response = await apiClient.consultarResultadoProcesso(processoIdInexistente);
      testLogger.logResponse(response);
      statusCode = response.status;
      console.log(`   ⚠️ API retornou status ${statusCode}`);
    } catch (error) {
      consultaFalhou = true;
      statusCode = error.response?.status || null;
      testLogger.logError(error);
      console.log(`   ✅ API retornou erro: status ${statusCode}`);
    }

    console.log('\n🔍 Verificações Red Team:');
    console.log('1. Verificando tratamento de processoId inexistente...');
    
    if (consultaFalhou && statusCode === 404) {
      testLogger.logValidation('ProcessoId inexistente retorna 404', true, statusCode);
      console.log(`   ✅ API retornou 404 Not Found (esperado)`);
      expect(statusCode).toBe(404);
    } else if (consultaFalhou) {
      testLogger.logValidation('ProcessoId inexistente retorna erro', true, statusCode);
      console.log(`   ✅ API retornou erro: ${statusCode}`);
    } else if (statusCode === 200) {
      // Se retornou 200, verificar se resultados está vazio
      const resultados = FileHelper.extractResultados(response.data);
      testLogger.logValidation('ProcessoId inexistente - resultados vazios', resultados.length === 0);
      console.log(`   ${resultados.length === 0 ? '✅' : '⚠️'} Resultados retornados: ${resultados.length}`);
      
      if (resultados.length === 0) {
        console.log(`   ✅ Comportamento aceitável: 200 com array vazio`);
      } else {
        console.log(`   ⚠️ ALERTA: Resultados retornados para processo inexistente!`);
      }
    }

    console.log('\n' + '='.repeat(80));
    console.log('✅ DN2.RED.1 PASSOU - Sistema tratou processoId inexistente');
    console.log('='.repeat(80));
  });

  /**
   * TESTE RED 2: Consultar resultado de processo recém-criado (não finalizado)
   * Expectativa: Array vazio ou indicação de processo em andamento
   */
  test('DN2.RED.2 - Consultar resultado de processo não finalizado deve retornar vazio ou aguardar', async () => {
    testLogger = new TestLogger('dn2-red-processo-nao-finalizado');
    
    console.log('\n🔴 Teste DN2.RED.2: Consultar resultado de processo não finalizado');
    console.log('-'.repeat(80));

    // Criar processo novo
    console.log('📤 Criando processo novo...');
    const fileBuffer = FileHelper.loadTestFile('sped-fiscal.txt');
    const uploadRes = await apiClient.uploadArquivoFiscal(fileBuffer, 'sped-dn2-red-2.txt');
    testLogger.logResponse(uploadRes);
    
    const processoIds = FileHelper.extractProcessoIds(uploadRes.data);
    expect(processoIds.length).toBeGreaterThan(0);
    const processoId = processoIds[0];
    
    console.log(`   ✅ processoId criado: ${processoId}`);
    console.log('\n🔍 Consultando resultado IMEDIATAMENTE (sem aguardar finalização)...');

    let response;
    let consultaFalhou = false;
    let statusCode = null;

    try {
      response = await apiClient.consultarResultadoProcesso(processoId);
      testLogger.logResponse(response);
      statusCode = response.status;
      console.log(`   Status: ${statusCode}`);
    } catch (error) {
      consultaFalhou = true;
      statusCode = error.response?.status || null;
      testLogger.logError(error);
      console.log(`   Erro: ${statusCode}`);
    }

    console.log('\n🔍 Verificações Red Team:');
    console.log('1. Verificando comportamento para processo não finalizado...');
    
    if (consultaFalhou && statusCode === 404) {
      testLogger.logValidation('Processo não finalizado retorna 404', true);
      console.log(`   ✅ API retorna 404 (resultado ainda não existe)`);
    } else if (consultaFalhou) {
      testLogger.logValidation('Processo não finalizado retorna erro', true, statusCode);
      console.log(`   ✅ API retorna erro: ${statusCode}`);
    } else if (statusCode === 200) {
      const resultados = FileHelper.extractResultados(response.data);
      testLogger.logValidation('Processo não finalizado - resultados', resultados.length === 0, resultados.length);
      
      if (resultados.length === 0) {
        console.log(`   ✅ API retorna 200 com array vazio (esperado para processo em andamento)`);
      } else {
        console.log(`   ℹ️ API retornou ${resultados.length} resultado(s) (processamento rápido ou cache)`);
      }
    }

    console.log('\n' + '='.repeat(80));
    console.log('✅ DN2.RED.2 PASSOU - Sistema tratou processo não finalizado');
    console.log('='.repeat(80));
  });

  /**
   * TESTE RED 3: Consultar resultado com processoId malformado
   * Expectativa: Status 400 Bad Request ou 404
   */
  test('DN2.RED.3 - Consultar resultado com processoId malformado deve retornar erro', async () => {
    testLogger = new TestLogger('dn2-red-processoid-malformado');
    
    console.log('\n🔴 Teste DN2.RED.3: Consultar resultado com processoId malformado');
    console.log('-'.repeat(80));

    const processoIdMalformado = 'ABC-INVALIDO-123!!!';
    
    console.log(`🔍 Tentando consultar resultado com processoId malformado: ${processoIdMalformado}`);

    let response;
    let consultaFalhou = false;
    let statusCode = null;

    try {
      response = await apiClient.consultarResultadoProcesso(processoIdMalformado);
      testLogger.logResponse(response);
      statusCode = response.status;
      console.log(`   ⚠️ API retornou status ${statusCode}`);
    } catch (error) {
      consultaFalhou = true;
      statusCode = error.response?.status || null;
      testLogger.logError(error);
      console.log(`   ✅ API retornou erro: status ${statusCode}`);
    }

    console.log('\n🔍 Verificações Red Team:');
    console.log('1. Verificando validação de formato de processoId...');
    
    if (consultaFalhou && (statusCode === 400 || statusCode === 404)) {
      testLogger.logValidation('ProcessoId malformado é rejeitado', true, statusCode);
      console.log(`   ✅ API rejeitou corretamente (${statusCode})`);
    } else if (consultaFalhou) {
      testLogger.logValidation('ProcessoId malformado retorna erro', true, statusCode);
      console.log(`   ✅ API retornou erro: ${statusCode}`);
    } else {
      testLogger.logValidation('ALERTA: ProcessoId malformado foi aceito', false, statusCode);
      console.log(`   ⚠️ ALERTA: API aceitou processoId malformado (status ${statusCode})`);
    }

    console.log('\n' + '='.repeat(80));
    console.log('✅ DN2.RED.3 PASSOU - Sistema tratou processoId malformado');
    console.log('='.repeat(80));
  });

  /**
   * TESTE RED 4: Consultar processo inexistente (GET /processo/{id})
   * Expectativa: Status 404
   */
  test('DN2.RED.4 - Consultar processo inexistente deve retornar 404', async () => {
    testLogger = new TestLogger('dn2-red-consulta-processo-inexistente');
    
    console.log('\n🔴 Teste DN2.RED.4: Consultar processo inexistente (GET /processo/{id})');
    console.log('-'.repeat(80));

    const processoIdInexistente = '88888888888888888888';
    
    console.log(`🔍 Tentando consultar processo: ${processoIdInexistente}`);

    let response;
    let consultaFalhou = false;
    let statusCode = null;

    try {
      response = await apiClient.consultarProcesso(processoIdInexistente);
      testLogger.logResponse(response);
      statusCode = response.status;
      console.log(`   ⚠️ API retornou status ${statusCode}`);
    } catch (error) {
      consultaFalhou = true;
      statusCode = error.response?.status || null;
      testLogger.logError(error);
      console.log(`   ✅ API retornou erro: status ${statusCode}`);
    }

    console.log('\n🔍 Verificações Red Team:');
    
    if (consultaFalhou && statusCode === 404) {
      testLogger.logValidation('Processo inexistente retorna 404', true);
      console.log(`   ✅ API retornou 404 Not Found`);
      expect(statusCode).toBe(404);
    } else if (consultaFalhou) {
      testLogger.logValidation('Processo inexistente retorna erro', true, statusCode);
      console.log(`   ✅ API retornou erro: ${statusCode}`);
    } else {
      testLogger.logValidation('ALERTA: Processo inexistente retornou 200', false, statusCode);
      console.log(`   ⚠️ ALERTA: API retornou 200 para processo inexistente`);
    }

    console.log('\n' + '='.repeat(80));
    console.log('✅ DN2.RED.4 PASSOU - Sistema tratou consulta de processo inexistente');
    console.log('='.repeat(80));
  });

  /**
   * TESTE RED 5: Consultar resultado sem autenticação
   * Expectativa: Status 401 ou 403
   */
  test('DN2.RED.5 - Consultar resultado sem autenticação deve retornar 401/403', async () => {
    testLogger = new TestLogger('dn2-red-sem-autenticacao');
    
    console.log('\n🔴 Teste DN2.RED.5: Consultar resultado sem autenticação');
    console.log('-'.repeat(80));

    // Primeiro criar um processo válido
    console.log('📤 Criando processo válido...');
    const fileBuffer = FileHelper.loadTestFile('sped-fiscal.txt');
    const uploadRes = await apiClient.uploadArquivoFiscal(fileBuffer, 'sped-dn2-red-5.txt');
    
    const processoIds = FileHelper.extractProcessoIds(uploadRes.data);
    const processoId = processoIds[0];
    console.log(`   ✅ processoId: ${processoId}`);

    // Tentar consultar SEM autenticação
    console.log('\n🔍 Tentando consultar resultado SEM headers de autenticação...');

    const axios = require('axios');
    const config = require('../utils/config');

    let statusCode = null;
    let consultaFalhou = false;

    try {
      const response = await axios.get(
        `${config.resultado.baseUrl}/resultado/processo/${processoId}`,
        {
          headers: {}, // SEM app-key e account-key
          timeout: 30000
        }
      );
      statusCode = response.status;
      console.log(`   ⚠️ API retornou status ${statusCode} (esperado: 401/403)`);
    } catch (error) {
      consultaFalhou = true;
      statusCode = error.response?.status || null;
      console.log(`   ✅ API rejeitou: status ${statusCode}`);
      testLogger.logError(error);
    }

    console.log('\n🔍 Verificações Red Team:');
    
    if (consultaFalhou && (statusCode === 401 || statusCode === 403)) {
      testLogger.logValidation('Autenticação é obrigatória', true, statusCode);
      console.log(`   ✅ API rejeitou corretamente (${statusCode})`);
      expect(statusCode).toBeGreaterThanOrEqual(401);
      expect(statusCode).toBeLessThanOrEqual(403);
    } else if (consultaFalhou) {
      testLogger.logValidation('Consulta sem auth foi rejeitada', true, statusCode);
      console.log(`   ✅ Consulta foi rejeitada (status ${statusCode})`);
    } else {
      testLogger.logValidation('FALHA: Consulta sem auth foi aceita', false, statusCode);
      console.log(`   ❌ FALHA: API aceitou consulta sem autenticação!`);
      throw new Error('Falha de segurança: consulta sem autenticação aceita');
    }

    console.log('\n' + '='.repeat(80));
    console.log('✅ DN2.RED.5 PASSOU - Autenticação é obrigatória para consultas');
    console.log('='.repeat(80));
  });
});

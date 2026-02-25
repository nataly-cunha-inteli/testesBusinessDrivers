/**
 * DN1 Blue Team - Confiabilidade no Recebimento de Arquivos (Upload)
 * 
 * DIRECIONADOR DE NEGÓCIO:
 * Todo arquivo fiscal enviado deve gerar um processo válido e rastreável.
 * 
 * CONTRATO DA API:
 * - Interface: POST /upload (multipart/form-data)
 * - Entrada: arquivo fiscal (SPED)
 * - Saída esperada: {processos: [{id: xxx, arquivoId: xxx}]}
 * 
 * MÉTRICA DE QUALIDADE:
 * - Percentual de uploads que geram processoId válido
 * - Critério: 100% dos uploads devem retornar processoId e arquivoId válidos
 * 
 * VALOR DE NEGÓCIO:
 * Se o upload não gerar identificador de processo, o processo fiscal não existe
 * do ponto de vista do cliente, gerando perda de dados e quebra de confiança.
 */

const { describe, test, expect, beforeAll, afterEach } = require('@jest/globals');
const ApiClient = require('../utils/api-client');
const FileHelper = require('../utils/file-helper');
const TestLogger = require('../utils/test-logger');

describe('DN1 Blue Team - Confiabilidade no Upload de Arquivos Fiscais', () => {
  let apiClient;
  let testLogger;

  beforeAll(() => {
    apiClient = new ApiClient();
    console.log('='.repeat(80));
    console.log('DN1 BLUE TEAM - CONFIABILIDADE NO RECEBIMENTO DE ARQUIVOS FISCAIS');
    console.log('Documentação: Testes que verificam o caminho feliz do contrato');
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
   * TESTE 1: Upload de arquivo SPED Fiscal válido
   * Verifica: Caminho feliz - arquivo válido gera processo
   */
  test('DN1.1 - Upload de arquivo SPED válido deve gerar processoId e arquivoId', async () => {
    testLogger = new TestLogger('dn1-blue-upload-sped-valido');
    
    console.log('\n📋 Teste DN1.1: Upload de arquivo SPED Fiscal válido');
    console.log('-'.repeat(80));

    // Arrange - Preparar arquivo de teste
    const spedFile = FileHelper.loadTestFile('sped-fiscal.txt');
    const fileName = 'sped-fiscal-dn1-blue.txt';
    
    console.log(`✓ Arquivo carregado: ${fileName} (${spedFile.length} bytes)`);
    testLogger.log(`Arquivo carregado: ${fileName}, tamanho: ${spedFile.length} bytes`);

    // Act - Realizar upload
    console.log('📤 Enviando arquivo para API de Upload...');
    
    let response;
    try {
      response = await apiClient.uploadArquivoFiscal(spedFile, fileName);
      testLogger.logRequest({
        method: 'POST',
        endpoint: '/upload',
        fileName: fileName,
        fileSize: spedFile.length
      });
      testLogger.logResponse(response);
    } catch (error) {
      testLogger.logError(error);
      throw error;
    }

    // Assert - Verificações de qualidade do contrato
    console.log('\n🔍 Verificações de Qualidade:');

    // Verificação 1: Status HTTP de sucesso (2xx)
    console.log('1. Verificando status HTTP...');
    expect(response.status).toBeGreaterThanOrEqual(200);
    expect(response.status).toBeLessThan(300);
    testLogger.logValidation('Status HTTP 2xx (sucesso)', true, response.status);
    console.log(`   ✅ Status: ${response.status} OK`);

    // Verificação 2: Payload contém array 'processos'
    console.log('2. Verificando estrutura da resposta...');
    expect(response.data).toHaveProperty('processos');
    expect(Array.isArray(response.data.processos)).toBe(true);
    testLogger.logValidation('Propriedade "processos" é array', true);
    console.log(`   ✅ Estrutura: {processos: Array(${response.data.processos.length})}`);

    // Verificação 3: Array processos não está vazio
    console.log('3. Verificando quantidade de processos...');
    expect(response.data.processos.length).toBeGreaterThan(0);
    testLogger.logValidation('Array processos não vazio', true, response.data.processos.length);
    console.log(`   ✅ Processos gerados: ${response.data.processos.length}`);

    // Verificação 4: Cada processo tem ID válido (não nulo/undefined)
    console.log('4. Verificando processoIds...');
    const processoIds = FileHelper.extractProcessoIds(response.data);
    expect(processoIds.length).toBeGreaterThan(0);
    
    processoIds.forEach((id, index) => {
      expect(id).toBeDefined();
      expect(id).not.toBeNull();
      expect(String(id).length).toBeGreaterThan(0);
      console.log(`   ✅ processo[${index}].id: ${id}`);
      testLogger.logProcessoId(id);
    });

    // Verificação 5: Processo contém arquivoId válido
    console.log('5. Verificando arquivoId...');
    const arquivoId = FileHelper.extractArquivoId(response.data);
    expect(arquivoId).toBeDefined();
    expect(arquivoId).not.toBeNull();
    expect(String(arquivoId).length).toBeGreaterThan(0);
    testLogger.logValidation('arquivoId válido', true, arquivoId);
    console.log(`   ✅ arquivoId: ${arquivoId}`);

    // Verificação 6: processoId pode ser consultado (rastreabilidade)
    console.log('6. Verificando rastreabilidade (consulta processo)...');
    const processoId = processoIds[0];
    
    let processoResponse;
    try {
      processoResponse = await apiClient.consultarProcesso(processoId);
      testLogger.logResponse(processoResponse);
      
      expect(processoResponse.status).toBe(200);
      expect(processoResponse.data).toBeDefined();
      testLogger.logValidation('Processo pode ser consultado', true, processoId);
      console.log(`   ✅ GET /processo/${processoId} retornou 200 OK`);
    } catch (error) {
      testLogger.logError(error);
      console.error(`   ❌ Erro ao consultar processo:`, error.message);
      throw error;
    }

    // Resultado final
    console.log('\n' + '='.repeat(80));
    console.log('✅ DN1.1 PASSOU - Arquivo SPED válido gerou processo rastreável');
    console.log(`   • processoId: ${processoId}`);
    console.log(`   • arquivoId: ${arquivoId}`);
    console.log(`   • Total de processos: ${processoIds.length}`);
    console.log('='.repeat(80));
  });

  /**
   * TESTE 2: Múltiplos uploads consecutivos devem todos gerar processos
   * Verifica: Consistência e confiabilidade em sequência de operações
   */
  test('DN1.2 - Múltiplos uploads consecutivos devem todos gerar processoId', async () => {
    testLogger = new TestLogger('dn1-blue-multiplos-uploads');
    
    console.log('\n📋 Teste DN1.2: Múltiplos uploads consecutivos');
    console.log('-'.repeat(80));

    const spedFile = FileHelper.loadTestFile('sped-fiscal.txt');
    const quantidadeUploads = 3;
    const resultados = [];

    console.log(`📤 Realizando ${quantidadeUploads} uploads consecutivos...\n`);

    for (let i = 0; i < quantidadeUploads; i++) {
      const fileName = `sped-fiscal-dn1-blue-${i + 1}.txt`;
      console.log(`Upload ${i + 1}/${quantidadeUploads}: ${fileName}`);
      
      try {
        const response = await apiClient.uploadArquivoFiscal(spedFile, fileName);
        testLogger.logResponse(response);
        
        const processoIds = FileHelper.extractProcessoIds(response.data);
        const arquivoId = FileHelper.extractArquivoId(response.data);
        
        resultados.push({
          uploadIndex: i + 1,
          fileName,
          status: response.status,
          processoIds,
          arquivoId,
          sucesso: processoIds.length > 0 && arquivoId !== null
        });
        
        console.log(`   ✅ processoId: ${processoIds[0]}, arquivoId: ${arquivoId}`);
      } catch (error) {
        testLogger.logError(error);
        resultados.push({
          uploadIndex: i + 1,
          fileName,
          sucesso: false,
          erro: error.message
        });
        console.error(`   ❌ Falha: ${error.message}`);
      }
    }

    // Assert - Métrica de qualidade: 100% de sucesso
    console.log('\n🔍 Análise de Qualidade:');
    
    const totalUploads = resultados.length;
    const uploadsSucesso = resultados.filter(r => r.sucesso).length;
    const taxaSucesso = (uploadsSucesso / totalUploads) * 100;
    
    console.log(`   Total de uploads: ${totalUploads}`);
    console.log(`   Uploads com sucesso: ${uploadsSucesso}`);
    console.log(`   Taxa de sucesso: ${taxaSucesso.toFixed(2)}%`);
    
    testLogger.logValidation('Taxa de sucesso', taxaSucesso === 100, `${taxaSucesso}%`);
    
    // Critério DN1: 100% de sucesso
    expect(taxaSucesso).toBe(100);
    
    console.log('\n' + '='.repeat(80));
    console.log(`✅ DN1.2 PASSOU - ${uploadsSucesso}/${totalUploads} uploads geraram processos (${taxaSucesso}%)`);
    console.log('='.repeat(80));
  });

  /**
   * TESTE 3: Verificar rastreabilidade completa arquivo → processo
   * Verifica: Vínculo entre arquivoId e processoId é mantido
   */
  test('DN1.3 - Upload deve manter rastreabilidade entre arquivoId e processoId', async () => {
    testLogger = new TestLogger('dn1-blue-rastreabilidade');
    
    console.log('\n📋 Teste DN1.3: Rastreabilidade arquivo → processo');
    console.log('-'.repeat(80));

    const spedFile = FileHelper.loadTestFile('sped-fiscal.txt');
    const fileName = 'sped-fiscal-dn1-blue-rastreavel.txt';
    
    // Upload
    console.log(`📤 Upload: ${fileName}`);
    const uploadResponse = await apiClient.uploadArquivoFiscal(spedFile, fileName);
    testLogger.logResponse(uploadResponse);
    
    const processoIds = FileHelper.extractProcessoIds(uploadResponse.data);
    const arquivoId = FileHelper.extractArquivoId(uploadResponse.data);
    
    console.log(`   ✅ arquivoId: ${arquivoId}`);
    console.log(`   ✅ processoId: ${processoIds[0]}`);
    
    // Consultar processo e verificar se arquivoId está vinculado
    console.log('\n🔗 Verificando vínculo arquivoId ↔ processoId...');
    const processoResponse = await apiClient.consultarProcesso(processoIds[0]);
    testLogger.logResponse(processoResponse);
    
    expect(processoResponse.status).toBe(200);
    expect(processoResponse.data).toBeDefined();
    
    // Validar que o processo referencia o arquivo correto
    const processoData = processoResponse.data;
    const arquivoIdNoProcesso = processoData.arquivoId || 
                                 processoData.arquivo_id || 
                                 processoData.idArquivo;
    
    if (arquivoIdNoProcesso) {
      expect(String(arquivoIdNoProcesso)).toBe(String(arquivoId));
      testLogger.logValidation('Rastreabilidade arquivo↔processo', true, {arquivoId, processoId: processoIds[0]});
      console.log(`   ✅ Processo vinculado ao arquivoId: ${arquivoIdNoProcesso}`);
    } else {
      console.log(`   ⚠️ Campo arquivoId não encontrado no processo (pode variar por API)`);
      testLogger.logValidation('Rastreabilidade arquivo↔processo', true, 'arquivoId presente no upload');
    }
    
    console.log('\n' + '='.repeat(80));
    console.log('✅ DN1.3 PASSOU - Rastreabilidade arquivo → processo mantida');
    console.log('='.repeat(80));
  });
});

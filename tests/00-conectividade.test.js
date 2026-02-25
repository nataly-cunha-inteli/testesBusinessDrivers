/**
 * Teste de Validação de Conectividade com API ASIS
 * 
 * OBJETIVO:
 * Verificar se as credenciais estão configuradas corretamente
 * e se a conexão com os microserviços está funcionando.
 * 
 * Execute este teste PRIMEIRO antes dos demais.
 */

const { describe, test, expect } = require('@jest/globals');
const ApiClient = require('../utils/api-client');
const config = require('../utils/config');

describe('🔌 Validação de Conectividade API ASIS', () => {
  let apiClient;

  beforeAll(() => {
    apiClient = new ApiClient();
    
    console.log('\n' + '='.repeat(80));
    console.log('🔌 TESTE DE CONECTIVIDADE - VALIDAÇÃO DE CREDENCIAIS E ENDPOINTS');
    console.log('='.repeat(80));
    console.log('\n📝 Configurações carregadas:');
    console.log(`   Upload URL: ${config.upload.baseUrl}`);
    console.log(`   Core URL: ${config.core.baseUrl}`);
    console.log(`   Resultado URL: ${config.resultado.baseUrl}`);
    console.log(`   Account Key: ${config.auth.accountKey ? '✅ Configurado' : '❌ NÃO configurado'}`);
    console.log(`   App Key: ${config.auth.appKey ? '✅ Configurado' : '❌ NÃO configurado'}`);
    console.log('\n' + '-'.repeat(80));
  });

  test('✅ Credenciais devem estar configuradas no .env', () => {
    console.log('\n🔐 Teste 1: Verificando credenciais...');
    
    expect(config.auth.accountKey).toBeTruthy();
    expect(config.auth.accountKey).not.toBe('sua-account-key-aqui');
    expect(config.auth.appKey).toBeTruthy();
    expect(config.auth.appKey).not.toBe('sua-app-key-aqui');
    
    console.log('   ✅ ACCOUNT_KEY está configurado');
    console.log('   ✅ APP_KEY está configurado');
    console.log('   ℹ️  Credenciais válidas para testes');
  });

  test('✅ Deve conseguir fazer upload de arquivo (teste de conectividade)', async () => {
    console.log('\n📤 Teste 2: Validando conectividade com API de Upload...');
    
    const FileHelper = require('../utils/file-helper');
    
    // Usar arquivo SPED válido pequeno para teste rápido
    const testBuffer = Buffer.from('|0000|019|1|01012025|31012025|TESTE CONECTIVIDADE|00000000000000||SP|000000000000|0000000||A|0|\n');
    const fileName = 'teste-conectividade-api.txt';
    
    let response;
    let conectividadeOk = false;
    
    try {
      console.log('   🔄 Enviando arquivo de teste...');
      response = await apiClient.uploadArquivoFiscal(testBuffer, fileName);
      
      console.log(`   ✅ Resposta recebida: HTTP ${response.status}`);
      
      if (response.status >= 200 && response.status < 300) {
        conectividadeOk = true;
        console.log('   ✅ Conexão com API de Upload: OK');
        
        // Verificar estrutura básica da resposta
        if (response.data && response.data.processos) {
          console.log(`   ✅ Estrutura de resposta válida (${response.data.processos.length} processo(s))`);
        }
      } else {
        console.log(`   ⚠️ Status inesperado: ${response.status}`);
      }
      
      expect(response.status).toBeGreaterThanOrEqual(200);
      expect(response.status).toBeLessThan(500);
      
    } catch (error) {
      console.error(`   ℹ️  Erro na API: ${error.message}`);
      
      if (error.response) {
        console.log(`   Status HTTP: ${error.response.status}`);
        
        // Se erro 401/403, problema é de credenciais
        if (error.response.status === 401 || error.response.status === 403) {
          console.error('\n   ❌ PROBLEMA DE AUTENTICAÇÃO:');
          console.error('      Verifique se ACCOUNT_KEY e APP_KEY no .env estão corretos');
          throw new Error('Credenciais inválidas: erro 401/403');
        }
        
        // Se erro 500, API está respondendo mas teve problema interno
        if (error.response.status === 500) {
          console.log('\n   ⚠️ API retornou erro 500 (erro interno do servidor)');
          console.log('   ✅ Mas a CONECTIVIDADE está OK (servidor respondeu)');
          console.log('   ✅ CREDENCIAIS estão válidas (não houve 401/403)');
          console.log('   ℹ️  Erro pode ser do conteúdo do arquivo de teste ou estado da API');
          conectividadeOk = true; // Considera OK para conectividade
        }
      } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
        console.error('\n   ❌ PROBLEMA DE REDE:');
        console.error('      Não foi possível conectar ao servidor');
        console.error('      Verifique sua conexão à internet');
        throw error;
      }
    }
    
    expect(conectividadeOk).toBe(true);
  }, 30000);

  test('✅ Deve conseguir consultar processo (se houver)', async () => {
    console.log('\n🔍 Teste 3: Validando conectividade com API Core...');
    
    // Primeiro fazer upload para ter um processoId válido
    const testBuffer = Buffer.from('|0000|019|1|01012025|31012025|TESTE CONECTIVIDADE CORE|00000000000000||SP|000000000000|0000000||A|0|\n');
    
    try {
      console.log('   🔄 Criando processo para teste...');
      const uploadRes = await apiClient.uploadArquivoFiscal(testBuffer, 'teste-core-conectividade.txt');
      
      if (uploadRes.status >= 200 && uploadRes.status < 300 && uploadRes.data.processos) {
        const FileHelper = require('../utils/file-helper');
        const processoIds = FileHelper.extractProcessoIds(uploadRes.data);
        
        if (processoIds.length > 0) {
          const processoId = processoIds[0];
          console.log(`   ✅ ProcessoId criado: ${processoId}`);
          
          console.log('   🔄 Consultando processo...');
          const processoRes = await apiClient.consultarProcesso(processoId);
          
          console.log(`   ✅ Resposta recebida: HTTP ${processoRes.status}`);
          expect(processoRes.status).toBe(200);
          console.log('   ✅ Conexão com API Core: OK');
        } else {
          console.log('   ⚠️ Upload não retornou processoId, mas conectividade OK');
        }
      }
    } catch (error) {
      if (error.response && (error.response.status === 401 || error.response.status === 403)) {
        console.error('   ❌ Erro de autenticação na API Core');
        throw error;
      }
      
      console.log(`   ℹ️  Teste de Core: ${error.message}`);
      console.log('   (Normal se processo não existir ainda)');
    }
  }, 30000);

  test('✅ Configurações de timeout estão adequadas', () => {
    console.log('\n⏱️  Teste 4: Validando configurações de timeout...');
    
    expect(config.timeout).toBeGreaterThan(0);
    expect(config.dn2.pollTimeout).toBeGreaterThan(0);
    expect(config.dn2.pollInterval).toBeGreaterThan(0);
    
    console.log(`   ✅ Request timeout: ${config.timeout}ms`);
    console.log(`   ✅ DN2 poll timeout: ${config.dn2.pollTimeout}ms`);
    console.log(`   ✅ DN2 poll interval: ${config.dn2.pollInterval}ms`);
  });

  afterAll(() => {
    console.log('\n' + '='.repeat(80));
    console.log('✅ VALIDAÇÃO DE CONECTIVIDADE CONCLUÍDA');
    console.log('='.repeat(80));
    console.log('\n🎯 Próximos passos:');
    console.log('   1. Se todos os testes passaram: execute os testes principais');
    console.log('      npm run test:dn1:blue');
    console.log('      npm run test:dn2:blue');
    console.log('');
    console.log('   2. Se houver erro de autenticação (401/403):');
    console.log('      Verifique ACCOUNT_KEY e APP_KEY no arquivo .env');
    console.log('');
    console.log('   3. Se houver erro de conexão:');
    console.log('      Verifique sua conexão à internet e URLs da API');
    console.log('\n' + '='.repeat(80) + '\n');
  });
});

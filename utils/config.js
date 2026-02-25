require('dotenv').config();

/**
 * Configurações centralizadas para testes de Business Drivers.
 * DN1: Confiabilidade no Upload
 * DN2: Confiabilidade na Geração de Resultados
 */
const config = {
  // URLs dos microserviços ASIS
  upload: {
    baseUrl: process.env.UPLOAD_BASE_URL || 'https://upload.stg.asistaxtech.com.br/api/v1',
  },
  core: {
    baseUrl: process.env.CORE_BASE_URL || 'https://core.stg.asistaxtech.com.br/api/v1',
  },
  resultado: {
    baseUrl: process.env.RESULTADO_BASE_URL || 'https://resultado.stg.asistaxtech.com.br/api/v1',
  },

  // Autenticação
  auth: {
    accountKey: process.env.ACCOUNT_KEY || '',
    appKey: process.env.APP_KEY || '',
  },

  // Timeouts (ms)
  timeout: parseInt(process.env.REQUEST_TIMEOUT) || 30000,

  // DN1: Confiabilidade no Upload
  dn1: {
    minSuccessRate: parseInt(process.env.DN1_MIN_SUCCESS_RATE) || 100, // 100% de sucesso esperado
  },

  // DN2: Confiabilidade na Geração de Resultados
  dn2: {
    minSuccessRate: parseInt(process.env.DN2_MIN_SUCCESS_RATE) || 99, // ≥99% de sucesso
    pollTimeout: parseInt(process.env.DN2_POLL_TIMEOUT) || 120000, // 2 minutos
    pollInterval: parseInt(process.env.DN2_POLL_INTERVAL) || 5000, // 5 segundos
    statusFinal: (process.env.PROCESSO_STATUS_FINAL || '201,FINALIZADO,CONCLUIDO,CONCLUÍDO,PROCESSADO')
      .split(',')
      .map(s => String(s).trim().toUpperCase()),
  },
};

module.exports = config;

/**
 * Logger estruturado para testes de Business Drivers.
 * Documentação: Gera evidências rastreáveis para aferição de qualidade.
 */
class TestLogger {
  constructor(testName) {
    this.testName = testName;
    this.startTime = Date.now();
    this.logs = [];
    this.requests = [];
    this.responses = [];
    this.validations = [];
    this.processoIds = [];
    this.errors = [];
  }

  /**
   * Registra requisição HTTP.
   * @param {Object} requestData
   */
  logRequest(requestData) {
    this.requests.push({
      timestamp: new Date().toISOString(),
      ...requestData
    });
  }

  /**
   * Registra resposta HTTP.
   * @param {Object} response Axios response
   */
  logResponse(response) {
    this.responses.push({
      timestamp: new Date().toISOString(),
      status: response.status,
      statusText: response.statusText,
      data: response.data,
      headers: response.headers
    });
  }

  /**
   * Registra validação de contrato.
   * @param {string} description
   * @param {boolean} passed
   * @param {any} value
   */
  logValidation(description, passed, value = null) {
    this.validations.push({
      timestamp: new Date().toISOString(),
      description,
      passed,
      value
    });
  }

  /**
   * Registra processoId para rastreabilidade.
   * @param {string|number} processoId
   */
  logProcessoId(processoId) {
    this.processoIds.push({
      timestamp: new Date().toISOString(),
      processoId
    });
  }

  /**
   * Registra erro.
   * @param {Error} error
   */
  logError(error) {
    this.errors.push({
      timestamp: new Date().toISOString(),
      message: error.message,
      stack: error.stack,
      response: error.response ? {
        status: error.response.status,
        data: error.response.data
      } : null
    });
  }

  /**
   * Registra log genérico.
   * @param {string} message
   * @param {string} level
   */
  log(message, level = 'info') {
    this.logs.push({
      timestamp: new Date().toISOString(),
      level,
      message
    });
  }

  /**
   * Gera relatório estruturado do teste.
   * @returns {Object}
   */
  generateReport() {
    const endTime = Date.now();
    const duration = endTime - this.startTime;

    return {
      testName: this.testName,
      startTime: new Date(this.startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      duration: `${duration}ms`,
      summary: {
        totalRequests: this.requests.length,
        totalResponses: this.responses.length,
        totalValidations: this.validations.length,
        validationsPassed: this.validations.filter(v => v.passed).length,
        validationsFailed: this.validations.filter(v => !v.passed).length,
        totalErrors: this.errors.length,
        processoIds: this.processoIds.map(p => p.processoId)
      },
      requests: this.requests,
      responses: this.responses,
      validations: this.validations,
      processoIds: this.processoIds,
      errors: this.errors,
      logs: this.logs
    };
  }
}

module.exports = TestLogger;

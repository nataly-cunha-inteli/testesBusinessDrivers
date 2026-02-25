# Documentação Técnica - Business Drivers

## 📘 Detalhamento dos Direcionadores de Negócio

Este documento complementa o [README.md](README.md) com detalhes técnicos sobre a implementação dos testes.

---

## DN1 - Confiabilidade no Recebimento de Arquivos

### Mapeamento Completo

| Aspecto | Especificação |
|---------|---------------|
| **Direcionador** | DN1 - Confiabilidade no Upload |
| **Interface API** | `POST /upload` (multipart/form-data) |
| **Entrada** | Arquivo fiscal SPED (.txt) |
| **Saída Esperada** | `{processos: [{id: xxx, arquivoId: xxx}]}` |
| **Critério de Qualidade** | 100% uploads → processoId válido |
| **Implementação Blue** | [tests/dn1-upload-blue.test.js](tests/dn1-upload-blue.test.js) |
| **Implementação Red** | [tests/dn1-upload-red.test.js](tests/dn1-upload-red.test.js) |
| **Utilitários** | [utils/api-client.js](utils/api-client.js) - `uploadArquivoFiscal()` |
| **Extração de Dados** | [utils/file-helper.js](utils/file-helper.js) - `extractProcessoIds()`, `extractArquivoId()` |

### Testes Blue Team - Cenários de Sucesso

#### DN1.1 - Upload de Arquivo SPED Válido
```javascript
test('DN1.1 - Upload de arquivo SPED válido deve gerar processoId e arquivoId')
```

**Pré-condição:**
- Arquivo SPED válido carregado (`sped-fiscal.txt`, 4792 linhas)
- Credenciais de autenticação configuradas

**Passos:**
1. Carregar arquivo SPED do sistema de arquivos
2. Fazer upload via `POST /upload`
3. Verificar resposta HTTP 2xx
4. Validar estrutura: `{processos: Array}`
5. Verificar array não vazio
6. Extrair e validar processoIds (não nulo, não undefined)
7. Extrair e validar arquivoId
8. Consultar processo via `GET /processo/{id}` (rastreabilidade)

**Assertivas:**
```javascript
expect(response.status).toBeGreaterThanOrEqual(200);
expect(response.status).toBeLessThan(300);
expect(response.data).toHaveProperty('processos');
expect(Array.isArray(response.data.processos)).toBe(true);
expect(response.data.processos.length).toBeGreaterThan(0);
expect(processoId).toBeDefined();
expect(processoId).not.toBeNull();
expect(arquivoId).toBeDefined();
expect(arquivoId).not.toBeNull();
expect(processoResponse.status).toBe(200);
```

**Evidências Geradas:**
- `reports/evidence/dn1-blue-upload-sped-valido-{timestamp}.json`

---

#### DN1.2 - Múltiplos Uploads Consecutivos
```javascript
test('DN1.2 - Múltiplos uploads consecutivos devem todos gerar processoId')
```

**Objetivo:** Validar consistência e métrica de qualidade DN1 (100%)

**Passos:**
1. Realizar 3 uploads consecutivos do mesmo arquivo SPED
2. Para cada upload, coletar resultado (sucesso/falha)
3. Calcular taxa de sucesso: `(sucessos / total) × 100`
4. Validar taxa de sucesso = 100%

**Assertivas:**
```javascript
const taxaSucesso = (uploadsSucesso / totalUploads) * 100;
expect(taxaSucesso).toBe(100); // Critério DN1: 100%
```

**Métrica Calculada:**
```
Taxa de sucesso: 3/3 = 100.00%
Critério DN1: 100% ✅ ATENDIDO
```

---

#### DN1.3 - Rastreabilidade Arquivo ↔ Processo
```javascript
test('DN1.3 - Upload deve manter rastreabilidade entre arquivoId e processoId')
```

**Objetivo:** Garantir vínculo entre arquivo enviado e processo gerado

**Passos:**
1. Fazer upload de arquivo
2. Extrair `arquivoId` e `processoId` da resposta
3. Consultar processo via `GET /processo/{id}`
4. Verificar se processo referencia o `arquivoId` correto

**Assertivas:**
```javascript
expect(processoResponse.status).toBe(200);
if (arquivoIdNoProcesso) {
  expect(String(arquivoIdNoProcesso)).toBe(String(arquivoId));
}
```

---

### Testes Red Team - Quebra de Contrato

#### DN1.RED.1 - Arquivo Vazio
```javascript
test('DN1.RED.1 - Upload de arquivo vazio deve ser rejeitado')
```

**Objetivo:** Garantir que sistema não aceita arquivos vazios

**Entrada:** `arquivo_vazio.txt` (0 bytes)

**Comportamento Esperado:**
- **Opção 1:** API rejeita com status 4xx (Bad Request)
- **Opção 2:** API aceita mas NÃO gera processoId

**Assertivas:**
```javascript
if (uploadFalhou || (statusCode >= 400)) {
  // ✅ Rejeição adequada
} else if (statusCode < 300) {
  const processoIds = FileHelper.extractProcessoIds(response.data);
  expect(processoIds.length).toBe(0); // NÃO deve gerar processoId
}
```

---

#### DN1.RED.2 - Estrutura Inválida
**Entrada:** `arquivo_estrutura_invalida.txt` (texto sem formato SPED)

#### DN1.RED.3 - Formato Incorreto
**Entrada:** `arquivo_formato_incorreto.json` (JSON ao invés de SPED)

#### DN1.RED.4 - Arquivo Truncado
**Entrada:** `sped_truncado.txt` (SPED incompleto)

#### DN1.RED.5 - Sem Autenticação
**Objetivo:** Validar segurança

**Passos:**
1. Fazer requisição sem headers `app-key` e `account-key`
2. Verificar rejeição com status 401 ou 403

**Assertivas:**
```javascript
expect(statusCode).toBeGreaterThanOrEqual(401);
expect(statusCode).toBeLessThanOrEqual(403);
```

---

## DN2 - Confiabilidade na Geração de Resultados

### Mapeamento Completo

| Aspecto | Especificação |
|---------|---------------|
| **Direcionador** | DN2 - Confiabilidade em Resultados |
| **Interface API 1** | `GET /processo/{id}` (consulta status) |
| **Interface API 2** | `GET /resultado/processo/{id}` (consulta resultados) |
| **Regra de Negócio** | Status FINALIZADO → ao menos 1 resultado |
| **Critério de Qualidade** | ≥99% processos finalizados com resultado |
| **Implementação Blue** | [tests/dn2-auditoria-blue.test.js](tests/dn2-auditoria-blue.test.js) |
| **Implementação Red** | [tests/dn2-auditoria-red.test.js](tests/dn2-auditoria-red.test.js) |
| **Utilitários** | [utils/api-client.js](utils/api-client.js) - `consultarProcesso()`, `consultarResultadoProcesso()`, `aguardarProcessoFinalizado()` |
| **Extração de Dados** | [utils/file-helper.js](utils/file-helper.js) - `extractResultados()`, `isStatusFinal()` |

### Testes Blue Team - Cenários de Sucesso

#### DN2.1 - Processo Finalizado Tem Resultado
```javascript
test('DN2.1 - Processo finalizado deve possuir ao menos um resultado sintético')
```

**Fluxo Completo:**
```
1. Upload arquivo SPED
   ↓
2. Extrair processoId
   ↓
3. Aguardar processo finalizar (polling)
   Status: 201, FINALIZADO, PROCESSADO
   ↓
4. Consultar resultado via GET /resultado/processo/{id}
   ↓
5. Validar: array com ao menos 1 resultado
```

**Estratégia de Polling:**
```javascript
// Configurável via .env
DN2_POLL_TIMEOUT=120000  // 2 minutos
DN2_POLL_INTERVAL=5000   // 5 segundos

// Implementação
while (Date.now() < deadline) {
  const response = await consultarProcesso(processoId);
  if (isStatusFinal(response.data)) {
    return response.data; // ✅ Finalizado
  }
  await sleep(interval);
}
```

**Assertivas:**
```javascript
expect(resultadoRes.status).toBe(200);
const resultados = FileHelper.extractResultados(resultadoRes.data);
expect(resultados.length).toBeGreaterThanOrEqual(1); // DN2: ao menos 1 resultado
```

---

#### DN2.2 - Métrica de Qualidade (≥99%)
```javascript
test('DN2.2 - Métrica: ≥99% dos processos finalizados devem ter resultado')
```

**Objetivo:** Validar critério DN2 com amostra de processos

**Passos:**
1. Criar N processos (exemplo: 3)
2. Para cada processo:
   - Aguardar finalização
   - Consultar resultado
   - Registrar se tem ou não resultado
3. Calcular métrica: `(com resultado / total) × 100`
4. Validar métrica ≥ 99%

**Cálculo:**
```javascript
const processosValidos = resultados.filter(r => r.uploadSucesso && r.processoId);
const processosComResultado = processosValidos.filter(r => r.temResultado);
const taxaSucesso = (processosComResultado.length / processosValidos.length) * 100;

expect(taxaSucesso).toBeGreaterThanOrEqual(config.dn2.minSuccessRate); // 99
```

**Exemplo de Saída:**
```
Total de processos criados: 3
Processos válidos: 3
Processos com resultado: 3
Taxa de sucesso: 100.00%
Critério DN2: ≥ 99%
✅ DN2.2 PASSOU
```

---

#### DN2.3 - Qualidade do Resultado
```javascript
test('DN2.3 - Resultado de auditoria deve conter dados estruturados')
```

**Objetivo:** Validar que resultado não é apenas presente, mas contém dados

**Assertivas:**
```javascript
const resultado = resultados[0];
expect(Object.keys(resultado).length).toBeGreaterThan(0);
// Resultado deve ter campos (não ser objeto vazio)
```

---

### Testes Red Team - Quebra de Contrato

#### DN2.RED.1 - ProcessoId Inexistente
**Entrada:** `processoId = '99999999999999999999'` (não existe)  
**Esperado:** Status 404 Not Found

#### DN2.RED.2 - Processo Não Finalizado
**Cenário:** Consultar resultado imediatamente após upload  
**Esperado:** Array vazio ou status indicando processamento

#### DN2.RED.3 - ProcessoId Malformado
**Entrada:** `processoId = 'ABC-INVALIDO-123!!!'`  
**Esperado:** Status 400 Bad Request ou 404

#### DN2.RED.4 - Consulta Processo Inexistente
**Interface:** `GET /processo/{id}`  
**Esperado:** Status 404

#### DN2.RED.5 - Sem Autenticação
**Objetivo:** Validar segurança na consulta de resultados  
**Esperado:** Status 401 ou 403

---

## 🔧 Arquitetura de Utilitários

### ApiClient - Cliente HTTP Centralizado

```javascript
class ApiClient {
  // Clientes por microserviço
  uploadClient: axios.AxiosInstance     // POST /upload
  coreClient: axios.AxiosInstance       // GET /processo/{id}
  resultadoClient: axios.AxiosInstance  // GET /resultado/processo/{id}
  
  // Métodos documentados
  uploadArquivoFiscal(buffer, fileName)           // DN1
  consultarProcesso(processoId)                   // DN2
  consultarResultadoProcesso(processoId)          // DN2
  aguardarProcessoFinalizado(processoId, timeout) // DN2 - Polling
}
```

**Interceptores:**
- Request: Log de `[UPLOAD/CORE/RESULTADO Request] METHOD URL`
- Response: Log de `[SERVICE Response] STATUS URL`
- Error: Log de `[SERVICE Error] STATUS DATA`

---

### FileHelper - Validação de Contratos

```javascript
class FileHelper {
  // Carregamento de dados
  static loadTestFile(fileName)  // Carrega de test-data/
  
  // DN1: Extração de dados
  static extractProcessoIds(responseData)  // {processos: [{id}]} → [id1, id2]
  static extractArquivoId(responseData)    // {processos: [{arquivoId}]} → arquivoId
  
  // DN2: Extração de dados
  static extractResultados(resultadoData)  // Array ou {resultados: []} → []
  static isStatusFinal(processoData)       // Verifica status 201/FINALIZADO
  
  // Evidências
  static saveEvidence(testName, evidence)  // Salva JSON em reports/evidence/
  
  // Red Team
  static createInvalidFile(type)  // Gera arquivos inválidos
}
```

---

### TestLogger - Rastreabilidade

```javascript
class TestLogger {
  logRequest(requestData)      // Captura requisições
  logResponse(response)        // Captura respostas
  logValidation(desc, passed, value)  // Registra validações
  logProcessoId(processoId)    // Rastreabilidade
  logError(error)              // Captura erros
  
  generateReport()  // Gera JSON estruturado:
    {
      testName, startTime, endTime, duration,
      summary: {totalRequests, totalValidations, validationsPassed, ...},
      requests: [...],
      responses: [...],
      validations: [...],
      processoIds: [...],
      errors: [...]
    }
}
```

**Exemplo de Evidência Gerada:**
```json
{
  "testName": "dn1-blue-upload-sped-valido",
  "startTime": "2026-02-25T18:48:00.000Z",
  "endTime": "2026-02-25T18:48:05.123Z",
  "duration": "5123ms",
  "summary": {
    "totalRequests": 2,
    "totalResponses": 2,
    "totalValidations": 8,
    "validationsPassed": 8,
    "validationsFailed": 0,
    "totalErrors": 0,
    "processoIds": ["12345678"]
  },
  "validations": [
    {
      "timestamp": "2026-02-25T18:48:02.000Z",
      "description": "Status HTTP 2xx (sucesso)",
      "passed": true,
      "value": 201
    }
  ]
}
```

---

## 📦 Configurações (.env)

```bash
# URLs da API ASIS
UPLOAD_BASE_URL=https://upload.stg.asistaxtech.com.br/api/v1
CORE_BASE_URL=https://core.stg.asistaxtech.com.br/api/v1
RESULTADO_BASE_URL=https://resultado.stg.asistaxtech.com.br/api/v1

# Autenticação (OBRIGATÓRIO)
ACCOUNT_KEY=sua-account-key-aqui
APP_KEY=sua-app-key-aqui

# Timeouts
REQUEST_TIMEOUT=30000
TEST_TIMEOUT=180000

# DN2: Polling
DN2_POLL_TIMEOUT=120000
DN2_POLL_INTERVAL=5000
PROCESSO_STATUS_FINAL=201,FINALIZADO,CONCLUIDO,CONCLUÍDO,PROCESSADO

# Critérios de Qualidade
DN1_MIN_SUCCESS_RATE=100   # 100%
DN2_MIN_SUCCESS_RATE=99    # ≥99%
```

---

## 🎯 Checklist de Qualidade

### DN1 - Upload Confiável
- [x] Upload de arquivo válido gera processoId
- [x] Upload de arquivo válido gera arquivoId
- [x] processoId pode ser consultado (rastreabilidade)
- [x] Múltiplos uploads consecutivos têm 100% de sucesso
- [x] Rastreabilidade arquivo ↔ processo mantida
- [x] Arquivo vazio é rejeitado ou não gera processoId
- [x] Estrutura inválida é tratada adequadamente
- [x] Formato incorreto é tratado adequadamente
- [x] Arquivo truncado é tratado adequadamente
- [x] Upload sem autenticação é rejeitado (401/403)

### DN2 - Resultados Confiáveis
- [x] Processo finalizado possui ao menos 1 resultado
- [x] Métrica ≥99% processos finalizados COM resultado
- [x] Resultado contém dados estruturados (não vazio)
- [x] ProcessoId inexistente retorna 404
- [x] Processo não finalizado retorna vazio ou aguardar
- [x] ProcessoId malformado retorna erro 400/404
- [x] Consulta processo inexistente retorna 404
- [x] Consulta sem autenticação é rejeitada (401/403)

---

## 📊 Exemplo de Execução

```bash
$ npm run test:dn1:blue

================================================================================
DN1 BLUE TEAM - CONFIABILIDADE NO RECEBIMENTO DE ARQUIVOS FISCAIS
Documentação: Testes que verificam o caminho feliz do contrato
================================================================================

📋 Teste DN1.1: Upload de arquivo SPED Fiscal válido
--------------------------------------------------------------------------------
✓ Arquivo carregado: sped-fiscal-dn1-blue.txt (247358 bytes)
📤 Enviando arquivo para API de Upload...
[UPLOAD Request] POST /upload
[UPLOAD Response] 201 - /upload

🔍 Verificações de Qualidade:
1. Verificando status HTTP...
   ✅ Status: 201 OK
2. Verificando estrutura da resposta...
   ✅ Estrutura: {processos: Array(1)}
3. Verificando quantidade de processos...
   ✅ Processos gerados: 1
4. Verificando processoIds...
   ✅ processo[0].id: 12345678
5. Verificando arquivoId...
   ✅ arquivoId: 87654321
6. Verificando rastreabilidade (consulta processo)...
   ✅ GET /processo/12345678 retornou 200 OK

================================================================================
✅ DN1.1 PASSOU - Arquivo SPED válido gerou processo rastreável
   • processoId: 12345678
   • arquivoId: 87654321
   • Total de processos: 1
================================================================================

📊 Evidência salva: dn1-blue-upload-sped-valido
```

---

## 🏆 Diferencial Competitivo

Este projeto demonstra:

1. **Regras de Negócio Documentadas em Código**: Cada DN tem contrato claro no código
2. **Aferição Automatizada**: Métricas (100%, ≥99%) calculadas automaticamente
3. **Evidências Rastreáveis**: JSON detalhado de cada execução
4. **Cobertura Blue + Red**: Conformidade E robustez testadas
5. **Qualidade como Ativo**: Testes são documentação viva e executável

---

**Próximos Passos:**
- Integração com CI/CD
- Monitoramento contínuo das métricas
- Expansão para DN3 (Rastreabilidade) e DN4 (Capacidade/Volume)

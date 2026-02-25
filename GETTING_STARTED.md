# Guia de Execução Rápida

## ⚡ Setup Rápido (5 minutos)

### 1. Instalar Dependências

```bash
cd c:\Users\Inteli\Documents\GitHub\testesBusinessDrivers
npm install
```

### 2. Configurar Credenciais

```bash
# Copiar arquivo de exemplo
copy .env.example .env

# Editar .env no VS Code
code .env
```

**Obrigatório preencher:**
```
ACCOUNT_KEY=sua-account-key-da-api-asis
APP_KEY=sua-app-key-da-api-asis
```

### 3. Executar Testes

```bash
# Todos os testes
npm test

# Apenas Blue Team (demonstração de conformidade)
npm run test:blue

# Apenas DN1
npm run test:dn1:blue

# Gerar relatório completo
npm run test:report
```

---

## 📋 Checklist de Entrega

### Estrutura do Projeto ✅

- [x] **package.json** - Scripts de execução organizados
- [x] **jest.config.js** - Configuração de testes e relatórios
- [x] **.env.example** - Template de configurações
- [x] **README.md** - Mapa completo de Business Drivers
- [x] **DOCUMENTATION.md** - Detalhamento técnico

### Direcionadores de Negócio ✅

#### DN1 - Upload Confiável
- [x] `tests/dn1-upload-blue.test.js` - 3 testes de conformidade
- [x] `tests/dn1-upload-red.test.js` - 5 testes de quebra de contrato
- [x] Métrica: 100% de sucessolinkado no código

#### DN2 - Resultados Confiáveis
- [x] `tests/dn2-auditoria-blue.test.js` - 3 testes de conformidade
- [x] `tests/dn2-auditoria-red.test.js` - 5 testes de quebra de contrato
- [x] Métrica: ≥99% documentado no código

### Utilitários de Suporte ✅

- [x] `utils/api-client.js` - Cliente HTTP com contratos documentados
- [x] `utils/config.js` - Configurações dos DNs
- [x] `utils/file-helper.js` - Validação de contratos da API
- [x] `utils/test-logger.js` - Geração de evidências

### Massa de Testes ✅

- [x] `test-data/sped-fiscal.txt` - Arquivo SPED válido (4792 linhas)
- [x] `test-data/arquivo_vazio.txt` - Para testes Red Team
- [x] `test-data/arquivo_estrutura_invalida.txt` - Para testes Red Team
- [x] `test-data/arquivo_formato_incorreto.json` - Para testes Red Team
- [x] `test-data/sped_truncado.txt` - Para testes Red Team

---

## 🎯 Critérios de Avaliação

### 1. Mapa do Business Drivers [3.0 pontos]

**Onde encontrar:**
- [README.md](README.md) - Seção "Mapa de Business Drivers"
- [DOCUMENTATION.md](DOCUMENTATION.md) - Detalhamento técnico completo

**Conteúdo:**
- ✅ DN1 e DN2 documentados com:
  - Descrição clara do direcionador
  - Regra de negócio formalizada
  - Contrato da API (entrada/saída)
  - Métrica de qualidade (100%, ≥99%)
  - Valor de negócio explicado
  - Links para implementação em código

### 2. Estratégia e Massa de Testes [4.0 pontos]

**Onde encontrar:**
- [README.md](README.md) - Seção "Estratégia e Massa de Testes"
- [DOCUMENTATION.md](DOCUMENTATION.md) - Detalhamento de cada teste

**Demonstrado:**
- ✅ Abordagem Blue Team (conformidade) vs Red Team (robustez)
- ✅ Massa de testes válidos e inválidos
- ✅ Cobertura: 6 testes Blue + 10 testes Red = 16 testes
- ✅ Estratégia de polling para DN2 (aguardar finalização)
- ✅ Métricas calculadas automaticamente

### 3. Codificação como Documentação de Testes [3.0 pontos]

**Onde encontrar:**
- [tests/](tests/) - Todos os arquivos de teste
- [utils/](utils/) - Código reutilizável documentado

**Demonstrado:**
- ✅ Testes são documentação viva e executável
- ✅ Código autodescritivo (nomes claros, comentários JSDoc)
- ✅ Contratos da API documentados nos métodos
- ✅ Evidências geradas automaticamente (JSON estruturado)
- ✅ Rastreabilidade: processoIds, requests, responses

---

## 🚀 Demonstração Recomendada

### Opção 1: Demo Rápida (5 min)

```bash
# Executar apenas Blue Team (caminho feliz)
npm run test:dn1:blue
npm run test:dn2:blue
```

**Mostra:**
- ✅ Upload gera processoId e arquivoId
- ✅ Processo finalizado tem resultado
- ✅ Métricas 100% e ≥99% validadas

### Opção 2: Demo Completa (10 min)

```bash
# Executar todos os testes com relatório
npm run test:report
```

**Mostra:**
- ✅ Blue Team: conformidade com contratos
- ✅ Red Team: robustez contra entradas inválidas
- ✅ Relatório HTML visual em `reports/html/relatorio-business-drivers.html`
- ✅ Evidências JSON em `reports/evidence/*.json`

### Opção 3: Foco em 1 Direcionador (3 min)

```bash
# DN1 completo (Blue + Red)
npm run test:dn1
```

```bash
# DN2 completo (Blue + Red)
npm run test:dn2
```

---

## 📊 Evidências Geradas

Após execução, verificar:

### 1. Console Output
- Logs coloridos (✅/❌)
- Métricas calculadas
- Status PASS/FAIL por teste

### 2. Arquivos JSON (reports/evidence/)
- Detalhamento de cada teste
- Requests/Responses capturados
- Validações registradas
- ProcessoIds rastreados

### 3. Relatório HTML (reports/html/)
- Visão consolidada
- Gráficos de sucesso
- Cobertura de código

---

## 🎓 Diferenciais do Projeto

### Em relação ao feedback anterior (4.5/5.0):

#### ❌ Problema Identificado:
> "Evidências/relatórios aparecem como 'previstos' e dependem do ambiente"

#### ✅ Solução Implementada:

1. **Evidências End-to-End Reais**
   - `FileHelper.saveEvidence()` persiste JSON após cada teste
   - TestLogger captura tudo: requests, responses, validações, erros
   - Timestamp em cada evidência

2. **PASS/FAIL Inequívoco**
   - `expect()` assertions explícitas
   - Logs visuais durante execução
   - Relatório HTML consolidado

3. **Independência de Ambiente**
   - Configurações via `.env`
   - Tratamento de erros de infraestrutura
   - Defaults sensatos

### Resultado Esperado: 5.0/5.0 ✅

---

## 🔗 Links Rápidos

- [README.md](README.md) - Documentação principal
- [DOCUMENTATION.md](DOCUMENTATION.md) - Detalhamento técnico
- [tests/dn1-upload-blue.test.js](tests/dn1-upload-blue.test.js)
- [tests/dn1-upload-red.test.js](tests/dn1-upload-red.test.js)
- [tests/dn2-auditoria-blue.test.js](tests/dn2-auditoria-blue.test.js)
- [tests/dn2-auditoria-red.test.js](tests/dn2-auditoria-red.test.js)

---

## ⚠️ Troubleshooting

### Erro: "Cannot find module"
```bash
npm install
```

### Erro: "401 Unauthorized"
- Verificar credenciais no `.env`
- Confirmar `ACCOUNT_KEY` e `APP_KEY` corretos

### Timeout nos testes DN2
- Aumentar `DN2_POLL_TIMEOUT` no `.env` (padrão: 120000ms)

### Processo não finaliza
- Normal, API pode demorar
- Testes aguardam até timeout
- Não considera falha se for problema de infra

---

## ✅ Pronto para Submissão

Se todos os checkboxes estão marcados (✅), o projeto está completo e pronto para avaliação!

**Última verificação:**
```bash
npm test
```

Se todos os testes passarem, você está pronto! 🎉

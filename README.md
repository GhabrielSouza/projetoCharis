# Projeto Charis

Sistema de gestão de beneficiários, profissionais, atendimentos, cestas básicas e salas de aula.

```
projetoCharis/
├── backend/    API REST — Laravel 12 + Sanctum (token Bearer) + DomPDF
└── frontend/   SPA — Angular 21 + PrimeNG (baseado no template Sakai)
```

## Rodando localmente

### Backend (http://localhost:8000)

```bash
cd backend
composer install
cp .env.example .env        # ajuste DB_* (MySQL) e CORS_ALLOWED_ORIGINS
php artisan key:generate
php artisan migrate --seed  # cria usuários iniciais, estados, cidades, áreas e tipos
php artisan serve
```

Dados fictícios para testar as telas (~14 meses de histórico, só roda em banco sem beneficiários/lançamentos):
`php artisan db:seed --class=DemoSeeder` — cria também `secretaria@charis.org` e `tesouraria@charis.org` (senha `charis2026`).
**Nunca rode em produção.**

Testes: `php artisan test` (SQLite em memória, não toca no banco real).

Notificações de aniversário rodam pelo agendador. Em produção, mantenha o cron
`* * * * * php /caminho/backend/artisan schedule:run`. Em desenvolvimento, use `php artisan schedule:work`.

### Frontend (http://localhost:4200)

```bash
cd frontend
npm install
npm start
```

A URL da API fica em `src/environments/environment.development.ts` (dev) e
`src/environments/environment.ts` (build de produção, padrão `/api` no mesmo domínio).

## API

Todas as rotas ficam em `/api` e, exceto o login, exigem `Authorization: Bearer <token>`.

| Recurso | Endpoints |
|---|---|
| Auth | `POST auth/login`, `POST auth/logout`, `GET/PUT auth/me`, `PUT auth/me/password` |
| Dashboard | `GET dashboard?ano=` |
| Apoio | `GET lookups/areas`, `lookups/tipos-atendimento`, `lookups/cidades?search=`, `lookups/horarios`, `lookups/opcoes` |
| Beneficiários | CRUD `beneficiarios` + `PATCH beneficiarios/{id}/toggle-status` |
| Profissionais | CRUD `profissionais` + `PATCH profissionais/{id}/toggle-status` |
| Atendimentos | CRUD `atendimentos` + `GET atendimentos/resumo` |
| Agendamentos | CRUD `agendamentos?status=` + `POST {id}/confirmar`, `PATCH {id}/cancelar`, `GET {id}/prontuario` (PDF) |
| Cestas | CRUD `cestas` |
| Salas | CRUD `salas` + `POST salas/{id}/alunos`, `DELETE salas/{id}/alunos/{beneficiario}` |
| Relatórios (PDF) | `GET relatorios/atendimentos/periodo`, `relatorios/atendimentos/beneficiario`, `relatorios/cestas`, `relatorios/anual` |
| Financeiro | `GET financeiro/resumo?ano=`, `GET financeiro/relatorio` (PDF), CRUD `financeiro/categorias`, CRUD `financeiro/lancamentos?tipo=&status=&data_inicio=&data_fim=&search=` + `PATCH {id}/pagar`, `PATCH {id}/cancelar` |
| Auditoria | `GET auditoria?evento=&modelo=&user_id=&data_inicio=&data_fim=&search=&page=`, `GET auditoria/filtros`, `GET auditoria/{id}` |
| Notificações | `GET notificacoes`, `GET notificacoes/contagem`, `PATCH notificacoes/{id}/lida`, `POST notificacoes/marcar-todas-como-lidas` |

### Perfis de acesso

| Perfil | Acessa |
|---|---|
| `admin` | Tudo, inclusive Usuários e Auditoria |
| `secretario` | Dashboard, beneficiários, profissionais, atendimentos, cestas, salas e relatórios |
| `tesoureiro` | Financeiro |

Todos acessam notificações e o próprio perfil. No backend a regra é o middleware `perfil:...` em `routes/api.php`
(admin passa em todos); no front, `perfilGuard(...)` nas rotas e o campo `perfis` dos itens do menu.
Usuários desativados não conseguem entrar e perdem as sessões abertas.

### Auditoria

Models que usam o trait `App\Models\Concerns\Auditable` registram sozinhos criação, alteração e exclusão
(quem fez, IP, valores antes/depois — senhas nunca são gravadas). Para auditar um model novo, basta
adicionar `use Auditable;` nele e incluí-lo em `Auditoria::MODELOS`. Ações que não passam por eventos do
Eloquent (login, vínculo de alunos em salas) chamam `Auditoria::registrar(...)` diretamente.

Erros de validação voltam como `422` no formato padrão do Laravel (`{ message, errors: { campo: [...] } }`), já em português.

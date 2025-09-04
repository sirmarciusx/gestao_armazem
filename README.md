# Sistema de Gestão de Armazém

Este é um sistema web para gestão de armazém que permite controle de vendas, geração de relatórios e gerenciamento de estoque.

## Visão Geral

O projeto foi desenvolvido para facilitar o gerenciamento de vendas, estoque e relatórios em armazéns de pequeno e médio porte, oferecendo interface intuitiva e recursos automatizados de backup.

## Estrutura do Projeto

```
├── public/               # Arquivos frontend
│   ├── css/             # Estilos CSS
│   ├── js/              # Scripts JavaScript
│   ├── sounds/          # Arquivos de áudio para notificações
│   ├── dashboard.html   # Página do painel de controle
│   ├── index.html       # Página inicial/login
│   └── relatorios.html  # Página de relatórios
│
├── server/              # Backend do sistema
│   ├── auth.js         # Autenticação
│   ├── routes.js       # Rotas da API
│   ├── server.js       # Servidor principal
│   ├── database/       # Banco de dados SQLite
│   └── backups/        # Backups automáticos das vendas
```

## Funcionalidades Principais

- Sistema de login e autenticação
- Dashboard para controle de vendas
- Geração de relatórios
- Sistema de backup automático das vendas
- Notificações sonoras para ações importantes
- Interface responsiva e intuitiva

## Tecnologias Utilizadas

- Frontend:
  - HTML5
  - CSS3
  - JavaScript vanilla
  
- Backend:
  - Node.js
  - SQLite (banco de dados)

## Requisitos

- Node.js >= 18.x
- npm >= 9.x
- Navegador moderno (Chrome, Edge, Firefox)

## Instalação e Execução

Clone o repositório e instale as dependências:

```bash
git clone <url-do-repositorio>
cd projeto-armazem
npm install
```

Inicie o servidor:

```bash
node server/server.js
```

Acesse a aplicação em seu navegador através do endereço:
```
http://localhost:3000
```

## Ambiente de Desenvolvimento

Para desenvolvimento, utilize o comando abaixo para reiniciar o servidor automaticamente a cada alteração:

```bash
npm install -g nodemon
nodemon server/server.js
```

## Exemplos de Uso

- Adicionar item ao estoque
- Realizar venda e visualizar relatório
- Restaurar backup manualmente (copie o arquivo desejado de `server/backups/` para o banco de dados)

## Segurança e Autenticação

O sistema utiliza autenticação básica via login. Recomenda-se alterar as credenciais padrão no arquivo `server/auth.js` após a instalação.

## Diferenciais

- Backups automáticos e manuais
- Notificações sonoras para ações críticas
- Interface amigável e responsiva
- Fácil restauração de dados

## Backups

O sistema realiza backups automáticos das vendas no formato JSON, armazenados no diretório `server/backups/`. Cada arquivo de backup possui um timestamp no nome para fácil identificação.

## Sons de Notificação

O sistema inclui feedbacks sonoros para melhor experiência do usuário:
- `item-adicionado.mp3`: Toca quando um novo item é adicionado
- `venda-sucesso.mp3`: Toca quando uma venda é concluída com sucesso

## Arquivo .gitignore

Este projeto possui um arquivo `.gitignore` configurado para evitar o versionamento de arquivos sensíveis, como banco de dados, backups, dependências, arquivos temporários e configurações locais. Isso garante maior segurança e organização do repositório.

Principais itens ignorados:
- `node_modules/` (dependências do Node.js)
- `server/database/*.db` (banco de dados)
- `server/backups/` (backups automáticos)
- `.env` (variáveis de ambiente)
- Arquivos de log, temporários e configurações do VS Code

Consulte o arquivo `.gitignore` para a lista completa.

## Suporte e Contato

Em caso de dúvidas, sugestões ou problemas, entre em contato pelo e-mail: suporte@armazemdigital.com

## Licença

Este projeto é distribuído sob licença MIT. Consulte o arquivo LICENSE para mais detalhes.

---
© 2025 Sistema de Gestão de Armazém. Todos os direitos reservados.

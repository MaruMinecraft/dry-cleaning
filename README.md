git clone https://github.com/MaruMinecraft/dry-cleaning/actions.git && cd dry-cleaning
# терминал 1
cd server && npm ci && npm start        # http://localhost:3001
# терминал 2
cd client && npm ci && npm run dev      # http://localhost:5173
# тесты
cd server && npm test
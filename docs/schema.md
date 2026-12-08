erDiagram
  CLIENT ||--o{ BOOKING : makes
  SERVICE ||--o{ BOOKING : "ordered in"
  MASTER ||--o{ SLOT : has
  SLOT ||--o{ BOOKING : "reserved by"
  CLIENT { string id string name string phone }
  SERVICE { string id string name int price int durationMin }
  MASTER { string id string name }
  SLOT { string id string masterId string start }
  BOOKING { string id string clientId string serviceId string slotId string status string createdAt }


flowchart LR
  B[Browser: React+Vite TSX] -- "/api (proxy)" --> A[Express REST API]
  A --> V[zod validation]
  A --> S[Store module]
  S --> F[(data/db.json)]
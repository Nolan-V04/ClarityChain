# ClarityChain - Transparent Charity Fund Management

A production-level charity fund management system with decentralized voting, blockchain integration, and strong security practices.

## 🚀 Tech Stack

- **Frontend**: React (Vite) + TailwindCSS
- **Backend**: Node.js (Express)
- **Database**: Supabase (PostgreSQL)
- **Blockchain**: Ethereum (Hardhat + Solidity)
- **Auth**: Supabase Auth (JWT)
- **Containerization**: Docker + Docker Compose

## 📋 Project Structure

```
ClarityChain/
├── backend/              # Express API
├── frontend/             # React UI
├── blockchain/           # Solidity contracts
├── docker-compose.yml    # Docker orchestration
└── README.md
```

## 🔧 Setup

### Quick Start

1. **Clone and install dependencies:**
   ```bash
   ./setup.sh
   ```

2. **Configure environment variables:**
   ```bash
   # Backend
   cp backend/.env.example backend/.env
   
   # Frontend
   cp frontend/.env.example frontend/.env
   
   # Blockchain
   cp blockchain/.env.example blockchain/.env
   ```

3. **Set up Supabase:**
   - Create a new Supabase project
   - Run the SQL schema from `backend/db/schema.sql`
   - Copy your project URL and API key to `.env` files

### Development

**Backend:**
```bash
cd backend
npm run dev  # Starts on http://localhost:3000
```

**Frontend:**
```bash
cd frontend
npm run dev  # Starts on http://localhost:5173
```

**Blockchain:**
```bash
cd blockchain
npm run node  # Starts local Ethereum network
# In another terminal:
npm run deploy:local
```

### Docker

```bash
docker-compose up
```

Services:
- Backend: http://localhost:3000
- Frontend: http://localhost:3001
- PostgreSQL: localhost:5432

## 🗄️ Database

The PostgreSQL schema includes:

- **profiles**: User accounts with roles
- **funds**: Charity fund details
- **donations**: Individual donations
- **requests**: Support requests from users
- **request_votes**: Donor voting records
- **transactions**: Transaction history
- **fund_assigned_donors**: Donor assignment for voting

All tables include proper indexes, foreign keys, and Row Level Security policies.

## 📡 API Endpoints

### Funds
- `POST /api/funds` - Create fund
- `GET /api/funds` - List funds
- `GET /api/funds/:fundId` - Get fund details
- `GET /api/funds/:fundId/summary` - Get fund summary

### Donations
- `POST /api/donations` - Create donation
- `GET /api/funds/:fundId/donations` - List fund donations
- `GET /api/donations/my` - Get user's donations

### Requests
- `POST /api/requests` - Create support request
- `GET /api/requests/:requestId` - Get request
- `GET /api/funds/:fundId/requests` - List fund requests

### Voting
- `POST /api/votes` - Submit vote
- `GET /api/requests/:requestId/votes` - Get request votes
- `GET /api/requests/:requestId/approval-rate` - Get approval stats

## ⛓️ Smart Contracts

### CharityFund.sol
- Accepts donations
- Handles disbursements
- Tracks balances and goals
- Emits events for transparency

### CharityFundFactory.sol
- Deploys individual charity funds
- Manages fund registry
- Enables fund discovery

**Deploy:**
```bash
cd blockchain
npm run deploy:sepolia
```

## 🔐 Security Features

- ✅ JWT-based authentication
- ✅ Supabase Auth integration
- ✅ Row-level security policies
- ✅ Input validation with Zod
- ✅ Error handling middleware
- ✅ Environment variable protection
- ✅ Double voting prevention

## 🎯 Key Features

1. **Transparent Fund Management**
   - Real-time fund status
   - Complete transaction history
   - Blockchain verification

2. **Decentralized Voting**
   - Random donor selection
   - Fair voting mechanism
   - 60% approval threshold

3. **User Roles**
   - Admins: Manage system
   - Donors: Fund and vote
   - Requesters: Submit requests

4. **Audit Trail**
   - All transactions logged
   - Smart contract events
   - Database audit tables

## 📊 Database Schema

See `backend/db/schema.sql` for complete schema with:
- Tables with UUID primary keys
- Foreign key constraints
- Performance indexes
- RLS security policies
- Trigger functions

## 🧪 Testing

### Backend Tests (TBD)
```bash
cd backend
npm test
```

### Smart Contract Tests
```bash
cd blockchain
npm test
```

## 📝 Seed Data

Initialize test data:
```bash
cd backend
node scripts/seed.js
```

Creates sample:
- Users (admin, donors, requesters)
- Funds
- Donations
- Support requests

## 🚀 Deployment

### Using Docker Compose
```bash
docker-compose up -d
```

### Manual Deployment
- Deploy backend to cloud platform (Render, Railway, etc.)
- Deploy frontend to CDN (Vercel, Netlify, etc.)
- Deploy blockchain to Sepolia testnet
- Configure Supabase for production

## 📞 Support

For issues or questions, please create an issue in the repository.

## 📄 License

MIT License - See LICENSE file

---

**Built with transparency and decentralization in mind.**

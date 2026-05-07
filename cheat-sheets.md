# Cheat Sheets

## Testing on local for admin app

```bash
docker compose up -d
bunx nx run admin-api:migration-run
bunx nx run admin-api:seed
# Terminal 1:
bunx nx run admin-api:serve
# Terminal 2:
bunx nx run admin-app:serve
# Open http://localhost:4200 → redirected to /login
# Login: admin@cocms.io / (password set in seed)
```

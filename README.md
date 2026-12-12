# AJEMIUA

Plateforme de l'association AJEMIUA : site public (actualités, événements, ressources islamiques, galerie, horaires et espaces de prière) et tableau de bord d'administration.

- `Ajemiua-back/` — API Django REST (JWT, Cloudinary, notifications Firebase)
- `Ajemiua-front/` — Application Next.js (PWA)

## Lancer en local

```bash
# Backend
cd Ajemiua-back && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
cd src && DEBUG=True ../.venv/bin/python manage.py migrate && DEBUG=True ../.venv/bin/python manage.py runserver

# Frontend
cd Ajemiua-front && pnpm install && NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 pnpm dev
```

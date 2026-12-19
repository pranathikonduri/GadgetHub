# GadgetHub

Full-stack electronics storefront built with Django REST Framework and React.

## Run

Backend:

```powershell
cd backend
py -m venv env
env\Scripts\activate
py -m pip install -r requirements.txt
py manage.py migrate
py manage.py seed_products
py manage.py runserver 8000
```

Frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. From another device on the same network, open
`http://<computer-LAN-IP>:3000` and set `GADGETHUB_LAN_HOST` to that IP before
starting Django. The API URL follows the page host for LAN access.

Demo seller: `Priya` / `secret123`

Demo customer: `Arjun` / `secret123`

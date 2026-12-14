# Desi Dhaba

Restaurant website (React) and live admin portal, served by Node.js + Express.

## Run it
Needs Node.js 20.19+ or 22.12+.

    npm install
    npm run build
    npm start

- Website: http://localhost:3001
- Admin:   http://localhost:3001/admin  (password: `dhaba123`)

For development with auto reload: `npm run dev`, then open http://localhost:5173

## Dish photos
On first start the server finds free-licence photos on Wikipedia (internet needed) and saves
the links in `data/photos.json`. Dishes without a photo show a drawing. Styles of one dish share
a photo. Credits: `/api/credits`. For a real restaurant, use photos of your own food.

## Change the admin password
Mac/Linux: `ADMIN_PASSWORD=yourpassword npm start`
Windows PowerShell: `$env:ADMIN_PASSWORD="yourpassword"; npm start`

## Demo: see the popup
Open `/admin` in one window and the website in another, then place an order.

## Files
- `server/menu.js` - the 1,200 sample dishes (edit names and prices here)
- `server/index.js` - API, orders, token numbers, admin login, live updates
- `src/Site.jsx`, `src/Gateway.jsx` - customer website and 3D scroll hero
- `src/Admin.jsx` - admin portal
- `src/styles.css` - colours, light and dark mode
- `data/orders.json` - saved orders (created automatically)

## Free hosting
Render (free web service, uses `render.yaml`) plus a MongoDB Atlas free cluster.
Set `ADMIN_PASSWORD` and `MONGODB_URI` in Render. Without `MONGODB_URI`, orders are saved to a local file.

## Before real use
Replace the placeholder address, use a strong password, and host over HTTPS. There is no online payment; customers pay at the counter or on delivery.

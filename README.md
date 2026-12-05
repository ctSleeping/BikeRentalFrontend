# Polku – BikeRental frontend

An HTML, CSS and JavaScript user interface for the BikeRental API built on the Backend course
(https://github.com/ctSleeping/BikeRental).

## Pages

- **index.html – Bikes**
  - Fetches bikes and stations from the API and shows them as cards with pictures.
  - Filtering by bike type, status and station (sent to the API as query parameters:
    `GET /api/bikes?type=&status=&stationId=`).
  - Search by name, sorting by price or name, and paging (in the browser).
- **admin.html – Admin** (requires admin credentials)
  - Login: `POST /api/auth/login` and role check `GET /api/users/me`
  - Add a bike (`POST /api/bikes`)
  - Edit a bike, including maintenance status (`PUT /api/bikes/{id}`)
  - Delete a bike (`DELETE /api/bikes/{id}`)

## Files

| File | Contents |
|---|---|
| `js/config.js` | API address (`http://localhost:5260`) |
| `js/api.js` | All fetch calls, token handling and error messages |
| `js/bikes.js` | Shared labels, price formatting and bike images (SVG) |
| `js/main.js` | Bike listing, filtering and paging |
| `js/admin.js` | Admin page |
| `css/styles.css` | Styles |

## Getting started

1. Start the backend: `dotnet run --project BikeRental.Api` (port 5260).
2. Allow the frontend's address in the backend's CORS settings (`Program.cs`):
   ```csharp
   .WithOrigins("http://localhost:5173", "http://localhost:5500", "http://127.0.0.1:5500")
   ```
3. Open `index.html` with VS Code's Live Server.
4. Log in to the admin page with `admin@example.com` / `Password123!`.

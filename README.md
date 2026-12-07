# QAREKEN — Kóp oyınshılı arena oyını

**Avtor:** Artur Jumabaev  
**Oyın túrleri:** Arena Atıspaq • Sheńberden shıǵarıw • Júgiriw jarısı  
**Temalar:** Kúndizgi tema • Túngi tema  

---

## 1. Kompyuterde (lokal) iske túsiriw

1. Kompyuterińizde **Node.js** (18+) ornatılǵan bolıwı kerek.
2. Terminalda (PowerShell yamasa CMD) oyın papkasına ótiń hám kerekli paketlerdi ornatıń:
   ```bash
   npm install
   npm start
   ```
3. Brauzerdi ashıp `http://localhost:3000` mánziline kiriń.

> **Oflayn oynaw ushın:** `public/index.html` faylın tikkeley brauzerde ashıw yamasa `python -m http.server 3000 --directory public` buyrıǵın qollanıw jetkilikli.

---

## 2. Bir Wi-Fi tarmaǵında (LAN) oynaw

1. Serverdi baslaǵan kompyuterdiń lokal IP-mánzilin biliń (`ipconfig` arqalı, mısalı: `192.168.1.15`).
2. Sol Wi-Fi-ǵa qosılǵan basqa kompyuterlerden brauzerde `http://192.168.1.15:3000` mánzilin ashıń.
3. **Onlayn oynaw** → **Xana jaratıw** túymesin basıń hám **Siltemeni kóshiriw** arqalı doslarıńızǵa jiberiń.

---

## 3. Render.com arqalı internetke shıǵarıw (Biypul)

1. Joybardı GitHub repozitoriyasına júkleń.
2. [Render.com](https://render.com) saytına kirip, **New → Web Service** tańlań.
3. Repozitoriyanı qosıń hám tómendegi sazlawlardı kirgiziń:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. **Create Web Service** túymesin basıń. Tayın bolǵannan soń berilgen `https://...onrender.com` siltemesi arqalı dúnyanıń qálegen jerinen doslarıńız benen oynay alasız!

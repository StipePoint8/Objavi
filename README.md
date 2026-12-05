# Objavi

Objavi je radni prostor za salone na hrvatskom. Provjerite raspored, pripremite objavu sa svojom fotografijom i preuzmite story spreman za ručnu objavu.

## Brzi početak

Potreban je Node.js 22.13+ i npm. Za prvo preuzimanje paketa potrebna je mreža.

```sh
git clone https://github.com/StipePoint8/Objavi.git
cd Objavi
npm ci
npm run demo
```

Otvorite [http://localhost:3000](http://localhost:3000). Otvorit će se **Studio Primjer** s izmišljenim terminima i oglednim fotografijama. Razvojni Sites dodatak simulira prijavu na lokalnoj adresi. Wrangler primjenjuje uključene migracije na lokalni D1, a izvorne datoteke sprema u lokalni R2. Za demo ne trebaju ChatGPT ni Cloudflare račun, API ključ ili konfiguracija privatnog projekta. Lokalni zapisi ostaju u `.wrangler/`. Za nov ogledni salon pokrenite demo iz svježeg klona.

## Od slobodnog termina do storyja

1. Kliknite **Pogled klijenta**, odaberite **Trajni lak** i sutrašnji datum. Odaberite slobodan sat, primjerice **11:00**. Zabilježite datum i sat. Za story nije potrebno poslati rezervaciju.
2. Kliknite **Natrag u salon → Moj sadržaj → Dodaj svoj rad**. Odaberite lokalnu datoteku [manicure-demo.png](public/images/manicure-demo.png), potvrdite pravo uporabe i kliknite **Spremi u moj sadržaj**. To je sintetička fotografija namijenjena ovom primjeru.
3. U **Mojoj galeriji** otvorite prenesenu fotografiju. Odaberite **Trajni lak** i kliknite **Pripremi objavu**. Ručno upišite termin u **Naslov**, primjerice „Slobodan termin 6. 12. u 11:00”. Prilagodite **Tekst uz objavu** i kliknite **Spremi izmjene**.
4. Otvorite spremljenu objavu i kliknite **Story PNG**. Preglednik preuzima `objavi-story.png` (1080 × 1920, 9:16). PNG sadrži naslov s terminom. Tekst uz objavu kopira se zasebno. Prenesite preuzeti PNG u Instagram ili drugu platformu kad ga želite objaviti.

![Pregled slobodnog termina u oglednom salonu](docs/01-slobodan-termin.png)

![Učitavanje ogledne fotografije](docs/02-ogledna-fotografija.png)

![Spremljen naslov s terminom i opcija Story PNG](docs/03-naslov-i-izvoz.png)

[Pogledajte stvarni PNG izvezen tijekom provjere](docs/objavi-story.png)

## Što još radi

- Kalendar s unosom, pomicanjem i otkazivanjem termina te CSV uvozom uz pregled redaka i izvozom.
- Cjenik, djelatnici, radno vrijeme, privatni pretpregled rezervacije i postavka vanjske poveznice za rezervacije.
- Privatna galerija, nacrti, PNG za objavu (1080 × 1350) i kratki animirani izvoz fotografije u podržanim preglednicima.
- Planiranje lokalnih kampanja, ručno istraživanje prilika, nacrti poruka i ručni unos rezultata. Oglasi, poruke i objave šalju se ručno izvan Objavi. Planirano vrijeme služi kao podsjetnik u planu.

## Provjere

```sh
npm run test:domain
npm run typecheck
npm run lint:app
npm run build
```

Uz pokrenuti `npm run demo`, u drugom terminalu pokrenite `npm run test:integration` (Python 3). Provjera se prijavljuje kroz lokalni Sites dodatak, koristi izmišljene podatke i briše svoje testne retke. Ogledni objekt koji je učitala ostaje u lokalnom R2. U provjerenom izdanju prošlo je 15 domenskih i 32 integracijske provjere, provjera tipova, lint aplikacije i build. `npm audit` nije prijavio poznate ranjivosti u zaključanim produkcijskim ili razvojnim ovisnostima pri provjeri.

## Produkcijske usluge

Aplikacija koristi Vinext i React, a produkcijski put predviđa **OpenAI Sites** s prijavom *Sign in with ChatGPT* i Cloudflare Workers okruženjem. Za objavu su potrebni pristup objavljivanju u vlastitom Sites projektu, njegova konfiguracija hostinga, D1 baza povezana kao `DB`, R2 spremnik povezan kao `FILES` i primijenjene migracije iz `drizzle/`. Sites proizvodnom Workeru prosljeđuje provjeren identitet. Izravno izlaganje Workerova izvora zahtijeva zaseban pouzdani sloj autentikacije koji uklanja korisnički zadana zaglavlja identiteta. Lokalna simulacija prijave dostupna je samo u razvojnom poslužitelju na loopback adresi. Poslovni podaci i mediji ograničeni su na salon prijavljenog vlasnika.

`wrangler.jsonc` sadrži lokalne vrijednosti namijenjene emulatoru. `npm run build` izrađuje Worker bez privatnih podataka o hostingu. Ako opskrbite vlastiti `.openai/hosting.json`, Sites dodatak uključuje taj manifest i migracije u paket za Sites. Dostupnost i uvjete objavljivanja provjerite za svoj Sites račun. [OpenAI Sites](https://github.com/openai/sites), [Sites Vite dodatak](https://www.npmjs.com/package/@openai/sites-vite-plugin)

Za vlastite Cloudflare resurse, Workers i D1 imaju besplatne kvote. Workers Paid kreće od 5 USD mjesečno po računu, uz naplatu korištenja iznad uključenih kvota. D1 prati pročitane i zapisane retke te pohranu. R2 Standard ima besplatne mjesečne kvote za pohranu i operacije, a iznad njih naplaćuje se korištenje. Provjerite uvjete za svoj račun i regiju. [Workers cijene](https://developers.cloudflare.com/workers/platform/pricing/), [D1 cijene](https://developers.cloudflare.com/d1/platform/pricing/), [R2 cijene](https://developers.cloudflare.com/r2/pricing/)

## License and English summary

Objavi is a Croatian-language salon workspace for scheduling, private media, content drafts and local marketing planning. Run `npm ci` and `npm run demo`, then open `http://localhost:3000`. To make a story, check an available time, upload a sample photo, type the time into the draft title and download the 9:16 PNG. Publishing happens manually in the destination app.

Izvorni kod je pod MIT licencom. Uključene komponente shadcn/ui imaju svoj MIT zapis. Manrope i Newsreader distribuiraju se pod SIL Open Font License 1.1. Ogledne fotografije generirane su za demonstraciju. Njihova distribucija dopuštena je uz ovaj projekt prema [bilješci o resursima](ASSETS.md). [MIT](LICENSE), [shadcn/ui](licenses/shadcn-MIT.txt), [Manrope](licenses/Manrope-OFL.txt), [Newsreader](licenses/Newsreader-OFL.txt)

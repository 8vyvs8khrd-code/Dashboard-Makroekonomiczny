# Dashboard makroekonomiczny: inflacja i bezrobocie w Polsce

## Opis projektu

Projekt zaliczeniowy z Computer Science (Akademia Leona Koźmińskiego), wariant 1: dashboard makroekonomiczny. Dane są pobierane z publicznego API Data360 Banku Światowego (baza WDI) bezpośrednio w przeglądarce, bez klucza.

**Pytanie:** jak zmieniały się inflacja i bezrobocie w Polsce w latach 2015–2025?

**Link do dashboardu:** [https://8vyvs8khrd-code.github.io/Dashboard-Makroekonomiczny/](https://8vyvs8khrd-code.github.io/Dashboard-Makroekonomiczny/)

**Repozytorium:** [github.com/8vyvs8khrd-code/Dashboard-Makroekonomiczny](https://github.com/8vyvs8khrd-code/Dashboard-Makroekonomiczny)

## Źródła danych

Dane pochodzą z Banku Światowego (World Development Indicators) przez publiczne API Data360 (baza WDI), które nie wymaga klucza.

| Wskaźnik | Kod | Opis | Jednostka | Częstotliwość |
| --- | --- | --- | --- | --- |
| Inflacja | `FP.CPI.TOTL.ZG` | Inflacja, ceny konsumenckie (roczna zmiana w %) | % | roczna |
| Bezrobocie | `SL.UEM.TOTL.ZS` | Bezrobocie ogółem (% siły roboczej), modelowane szacunki ILO | % | roczna |

**Adresy żądań:**

- Inflacja: `https://data360api.worldbank.org/data360/data?DATABASE_ID=WB_WDI&INDICATOR=WB_WDI_FP_CPI_TOTL_ZG&REF_AREA=POL&timePeriodFrom=2015&timePeriodTo=2025&skip=0`
- Bezrobocie: `https://data360api.worldbank.org/data360/data?DATABASE_ID=WB_WDI&INDICATOR=WB_WDI_SL_UEM_TOTL_ZS&REF_AREA=POL&timePeriodFrom=2015&timePeriodTo=2025&skip=0`

**Parametry i format odpowiedzi:** `DATABASE_ID` (baza, `WB_WDI` to World Development Indicators), `INDICATOR` (`WB_WDI_` plus kod wskaźnika z kropkami zamienionymi na `_`), `REF_AREA` (kraj ISO3), `timePeriodFrom` i `timePeriodTo` (zakres lat), `skip` (przesunięcie stronicowania). Odpowiedź to obiekt `{ "count": 11, "value": [...] }`, a każda obserwacja ma m.in. `TIME_PERIOD` (rok) i `OBS_VALUE` (wartość zapisana jako tekst).

**Zmiana adresu API (2026-12-19):** pierwotnie aplikacja używała `api.worldbank.org/v2/country/...`; między 2026-11-29 a 2026-12-19 ten endpoint przestał zwracać nagłówek `Access-Control-Allow-Origin`, więc przeglądarka blokowała zapytania ze strony na GitHub Pages (błąd CORS). Aplikację, kolekcję Postmana i dokumentację przepięto na Data360, które zwraca te same wskaźniki WDI z poprawnymi nagłówkami CORS. Wartości zgadzają się ze starym API (np. inflacja 2023: 11,529 %, bezrobocie 2024: 2,807 %).

**Objaśnienie kodów:** `FP.CPI.TOTL.ZG` to obszar cen (`FP`), indeks cen konsumenckich (`CPI`), wszystkie kategorie łącznie (`TOTL`) i roczna stopa wzrostu w % (`ZG`). `SL.UEM.TOTL.ZS` to rynek pracy (`SL`), bezrobocie (`UEM`), ogółem (`TOTL`) i udział w % (`ZS`). Wskaźnik `SL.UEM.TOTL.NE.ZS` (szacunek krajowy) jest innym wskaźnikiem i nie jest używany.

**Wartości:** są już w procentach (np. `3.81` oznacza 3,81 %), więc nie mnoży się ich przez 100. `OBS_VALUE` jest tekstem (np. `"3.790609"`), a aplikacja zamienia je na liczbę; jednostkę opisuje `UNIT_MEASURE` (`PC_A` dla inflacji, `PT_LF` dla bezrobocia), a w aplikacji ustawiona jest jednostka `%`. Brak danych to `null` (w CSV pusta komórka), nigdy zero.

**Dokumentacja i strony wskaźników:** [dokumentacja API](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation), [inflacja](https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=PL), [bezrobocie](https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS?locations=PL).

**Licencja:** dane Banku Światowego są udostępniane na otwartej licencji (CC BY 4.0); przy wykorzystaniu należy podać źródło.

## Struktura repozytorium i pliki z danymi

| Plik | Zawartość |
| --- | --- |
| `README.md` | ten dokument |
| `index.html`, `src/` | aplikacja (React, Vite, TypeScript). `src/api/worldBankClient.ts`: pobieranie i przekształcanie danych z API. `src/import/fileImporter.ts`: import CSV/XLS/XLSX z prototypu. `src/charts/chartUtils.ts`: filtr lat i obliczenie zmiany rok do roku. `src/components/`: filtr lat, tabela podglądu, panel źródeł i interpretacji, status API |
| `.github/workflows/deploy.yml` | wdrożenie na GitHub Pages |
| `data/dane_world_bank.xlsx` | arkusz porównania danych z API i ze stroną Banku Światowego (arkusz `dane_world_bank_do porównania`), zawiera dane z API dla Polski 2015–2025; drugi arkusz `screenshoty` na zrzuty ekranu |
| `data/proba.xlsx` | fikcyjna próbka z polecenia, tylko do testu importu |
| `data/dane_testowe.csv` | fikcyjne dane testowe 2015–2025 wygenerowane przez AI |
| `postman/Projekt - zaliczenie Generatywna AI.postman_collection.json` | eksport kolekcji Postmana (v2.1) |
| `.env.example` | szablon zmiennych środowiskowych z AI Studio, zawiera tylko wartości przykładowe; w repozytorium nie ma kluczy |

Pliki `proba.xlsx` i `dane_testowe.csv` zawierają dane fikcyjne i służą tylko do testów importu, filtra lat i obsługi brakującej wartości. Prototyp z wczytywaniem plików CSV, XLS i XLSX jest zachowany w kodzie (`src/import/`) zgodnie z poleceniem.

## Jak uruchomić

- **Wersja wdrożona:** otwórz link do dashboardu z początku dokumentu.
- **Lokalnie:** `npm install --legacy-peer-deps`, potem `npm run dev` i otwórz `http://localhost:3000` (port ustawiony w `package.json`).
- **Budowanie:** `npm run build` (wynik w folderze `dist/`).
- **Wymagania:** Node.js 22 (wersja użyta w workflow) oraz nowoczesna przeglądarka z dostępem do internetu. Nie są potrzebne klucze ani konta, bo API Banku Światowego jest publiczne.
- **Wdrożenie:** GitHub Pages przez GitHub Actions (`.github/workflows/deploy.yml`, uruchamiane po pushu na `main`). W `vite.config.ts` ustawiono `base: './'`, aby ścieżki działały pod adresem repozytorium. Flaga `--legacy-peer-deps` omija konflikt wersji `esbuild` i `vite` podczas instalacji.

## Kolekcja Postmana

Plik: `postman/Projekt - zaliczenie Generatywna AI.postman_collection.json` (eksport v2.1). Kolekcja zawiera dwa żądania GET (`Inflacja`, `Bezrobocie`), każde z:

- opisem parametrów (`DATABASE_ID`, `INDICATOR`, `REF_AREA`, `timePeriodFrom`, `timePeriodTo`, `skip`) i pól odpowiedzi w zakładce Docs, wraz z objaśnieniem kodu wskaźnika i jednostki,
- zapisaną przykładową odpowiedzią,
- trzema testami: status HTTP 200; struktura (obiekt z polem `count` i niepustą tablicą `value`, której obserwacje mają `TIME_PERIOD`, `OBS_VALUE`, `INDICATOR`, `REF_AREA`, `UNIT_MEASURE`); typ i zakres `OBS_VALUE` (tekst zamienialny na liczbę lub brak wartości; inflacja od −5 do 100, bezrobocie od 0 do 40). Przy błędnym parametrze API zwraca status 200 i pustą tablicę `value`, dlatego test struktury wymaga niepustej tablicy.

## Porównanie danych z API i ze strony Banku Światowego

Wartości z API zgadzają się ze stroną data.worldbank.org w granicach zaokrąglenia. Porównano po dwie obserwacje dla każdego wskaźnika (Polska, dane roczne). Porównanie wykonano 2026-11-29 na starym endpoincie i powtórzono 2026-12-19 dla Data360, wartości są takie same; odpowiedź nowego API nie podaje daty aktualizacji danych.

| Wskaźnik | Rok | API (Data360) | Strona WB | Różnica (wartość bezwzględna) | Tolerancja | Zgodne |
| --- | --- | --- | --- | --- | --- | --- |
| Inflacja | 2019 | 2,227 % | 2,2 % | 0,027 | 0,05 | tak |
| Inflacja | 2023 | 11,529 % | 11,5 % | 0,029 | 0,05 | tak |
| Bezrobocie | 2020 | 3,155 % | 3,2 % | 0,045 | 0,05 | tak |
| Bezrobocie | 2024 | 2,807 % | 2,8 % | 0,007 | 0,05 | tak |

Strona podaje jedno miejsce po przecinku, a API trzy, więc największa możliwa różnica wynosi 0,05 (tolerancja). Wszystkie zmierzone różnice (od 0,007 do 0,045) mieszczą się w tym przedziale. Do obliczeń w dashboardzie używane są wartości z API, bo są dokładniejsze.

**Zestawienie z linkami:** plik `data/dane_world_bank.xlsx`, arkusz `dane_world_bank_do porównania`. Dla każdej pary wartości zawiera jednostkę, datę aktualizacji danych, link, datę sprawdzenia, tolerancję i konkluzję.

**Źródła na stronie WB:** [inflacja](https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?end=2025&locations=PL&start=2015&view=chart), [bezrobocie](https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS?end=2025&locations=PL&start=2014).

**Jednostka, definicja, częstotliwość:**

- Jednostka: oba wskaźniki w %.
- Inflacja: roczna zmiana indeksu cen konsumenckich (CPI), czyli procentowa zmiana kosztu koszyka dóbr i usług kupowanych przez przeciętnego konsumenta względem roku poprzedniego.
- Bezrobocie: odsetek osób w sile roboczej, które nie mają pracy, ale jej szukają i są gotowe ją podjąć (modelowane szacunki ILO).
- Częstotliwość: roczna w obu źródłach.

**Uwaga o niezależności źródeł:** strona i API to to samo źródło (Bank Światowy), więc porównanie sprawdza poprawność pobrania i przepisania danych, a nie niezależność źródeł.

## Test dostępu z przeglądarki (GitHub Pages)

- **2026-12-19 (Data360):** dashboard na GitHub Pages pobiera dane z `data360api.worldbank.org` bez klucza i bez błędu CORS.
- **2026-11-29 (stary endpoint):** test na stronie [https://8vyvs8khrd-code.github.io/test-api-genAI-zal/](https://8vyvs8khrd-code.github.io/test-api-genAI-zal/) dotyczył starego endpointu (`api.worldbank.org/v2`), który później przestał wysyłać nagłówek CORS. Strona testowa wyświetliła wówczas dane dla Polski (inflacja 2025: 3,814 %, 2024: 3,791 %, 2023: 11,529 %), zgodne z Postmanem i plikiem CSV.

## Obliczenia

Miara: zmiana rok do roku w punktach procentowych (pp), bo oba wskaźniki są już stopami procentowymi (stopa rosnąca z 5 % do 6 % to zmiana o 1 pp, nie o 20 %). Obliczenie wykonuje przeglądarka (funkcja `calculateYoYChangePp` w `src/charts/chartUtils.ts`) po każdej zmianie zakresu lat. Rokiem bieżącym jest ostatni rok wybranego zakresu, a poprzednim rok wcześniejszy, więc aby zobaczyć zmianę 2023 → 2024, ustaw zakres kończący się na 2024. Brak wartości bieżącego lub poprzedniego roku oznacza brak wyniku, nie zero.

```math
\Delta_t = x_t - x_{t-1}
```

**Sprawdzenie ręczne (2023 → 2024):**

| Wskaźnik | Obliczenie ręczne | Wynik w aplikacji |
| --- | --- | --- |
| Inflacja | 3,791 − 11,529 = −7,738 pp | **−7,738 pp** |
| Bezrobocie | 2,807 − 2,743 = +0,064 pp | +0,064 pp |

## Scenariusz demonstracji

**Typowa ścieżka**

1. Otwarcie dashboardu: aplikacja pobiera dane z API Banku Światowego i pokazuje dwa wykresy (inflacja i bezrobocie, Polska, 2015–2025).
2. Zmiana zakresu lat w filtrze (np. 2023–2025): wykresy i obliczenia się przeliczają.
3. Odczyt zmiany rok do roku i porównanie z obliczeniem ręcznym (tabela w sekcji Obliczenia).

**Przypadek błędu**

1. W narzędziach przeglądarki (Network, Block Request URL) zablokowano żądanie do `data360api.worldbank.org`, po czym odświeżono stronę.
2. Aplikacja pokazuje komunikat „Błąd połączenia z publicznym API Banku Światowego." z podpowiedzią „Sprawdź połączenie z internetem lub spróbuj ponownie za chwilę." oraz przyciski „Spróbuj ponownie" i „Wybierz plik lokalny". Wystarczy zablokować jedno z dwóch żądań, bo dashboard wymaga obu wskaźników.
3. Po odblokowaniu żądania i kliknięciu „Spróbuj ponownie" dane wczytują się ponownie.

**Pozostałe stany**

- Ładowanie: szkielet układu strony i tekst „Pobieranie danych makroekonomicznych z API Banku Światowego...".
- Pusty zakres lat: filtr oferuje tylko lata, które są w danych, więc przy danych z API nie da się wybrać pustego zakresu. Komunikat „w przedziale RRRR–RRRR brak danych liczbowych dla prezentowanych wskaźników" pojawia się tylko wtedy, gdy w wybranym zakresie oba wskaźniki nie mają żadnej wartości (np. we wczytanym pliku z pustymi komórkami); wtedy aplikacja pokazuje też przycisk przywracający zakres.
- Brak danych z API: „Brak danych dla wybranych wskaźników" z przyciskami „Spróbuj ponownie" i „Wybierz plik".
- Brak wartości w danych: przerwa w linii wykresu, nie zero, oraz licznik „Braki danych".

## Wykorzystanie AI

Prototyp i integrację z API zbudowano z pomocą Google AI Studio. Żądania i testy API przygotowano w Postmanie. Asystent AI pomagał w planowaniu oraz redakcji dokumentacji. Zmianę adresu API po problemie z CORS wykonano z pomocą asystenta AI. Wyniki sprawdzono ręcznie. Klucze i hasła nie są przechowywane w repozytorium ani w kodzie dostarczanym do przeglądarki (API nie wymaga klucza).

# Dashboard makroekonomiczny: inflacja i bezrobocie w Polsce
 
Projekt zaliczeniowy z Computer Science (Akademia Leona Koźmińskiego), wariant 1: dashboard makroekonomiczny.
 
**Pytanie, na które odpowiada dashboard:** jak zmieniały się inflacja i bezrobocie w Polsce w latach 2015–2025?
 
**Link do dashboardu:** `<uzupełnić po wdrożeniu na GitHub Pages>`
 
## Spis treści
1. [Źródła danych](#źródła-danych)
2. [Struktura repozytorium](#struktura-repozytorium)
3. [Jak uruchomić](#jak-uruchomić)
4. [Kolekcja Postmana](#kolekcja-postmana)
5. [Porównanie danych z API i ze strony Banku Światowego](#porównanie-danych-z-api-i-ze-strony-banku-światowego)
6. [Test dostępu z przeglądarki (GitHub Pages)](#test-dostępu-z-przeglądarki-github-pages)
7. [Obliczenia](#obliczenia)
8. [Scenariusz demonstracji](#scenariusz-demonstracji)
9. [Wykorzystanie AI](#wykorzystanie-ai)
## Źródła danych
 
### Dane główne: Bank Światowy (World Development Indicators)
Dane pochodzą z publicznego API Banku Światowego, które nie wymaga klucza.
 
| Wskaźnik | Kod | Opis | Jednostka | Częstotliwość |
|---|---|---|---|---|
| Inflacja | `FP.CPI.TOTL.ZG` | Inflacja, ceny konsumenckie (roczna zmiana w %) | % | roczna |
| Bezrobocie | `SL.UEM.TOTL.ZS` | Bezrobocie ogółem (% siły roboczej), modelowane szacunki ILO | % | roczna |
 
**Adresy żądań:**
- Inflacja: `https://api.worldbank.org/v2/country/POL/indicator/FP.CPI.TOTL.ZG?format=json&date=2015:2025`
- Bezrobocie: `https://api.worldbank.org/v2/country/POL/indicator/SL.UEM.TOTL.ZS?format=json&date=2015:2025`
**Data ostatniej aktualizacji danych według API:** 2026-11-11 (pole `lastupdated` w metadanych odpowiedzi).
 
**Dokumentacja API:** https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation
 
**Strony wskaźników:**
- Inflacja: https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=PL
- Bezrobocie: https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS?locations=PL
**Licencja:** dane Banku Światowego są udostępniane na otwartej licencji (CC BY 4.0); przy wykorzystaniu należy podać źródło. `<zweryfikować na stronie Banku Światowego>`
 
### Objaśnienie kodów wskaźników
| Kod | Znaczenie części |
|---|---|
| `FP.CPI.TOTL.ZG` | `FP` obszar cen, `CPI` indeks cen konsumenckich, `TOTL` wszystkie kategorie łącznie, `ZG` roczna stopa wzrostu w % |
| `SL.UEM.TOTL.ZS` | `SL` ochrona socjalna i rynek pracy, `UEM` bezrobocie, `TOTL` ogółem, `ZS` udział w % |
 
Wskaźnik `SL.UEM.TOTL.NE.ZS` (szacunek krajowy) jest innym wskaźnikiem niż używany `SL.UEM.TOTL.ZS` (modelowane szacunki ILO) i nie jest używany w projekcie.
 
### Interpretacja wartości
Wartości z API są już w procentach (np. `3.81` oznacza 3,81 %), nie mnoży się ich przez 100. Pole `unit` w odpowiedzi jest puste, więc jednostkę `%` ustawia aplikacja. Brak danych dla danego roku to `null` (w pliku CSV pusta komórka), nigdy zero.
 
## Struktura repozytorium
```
/
├── README.md
├── index.html                       (aplikacja, wersja z API)  <uzupełnić po Zadaniu 3>
├── data/
│   ├── dane_world_bank.csv          prawdziwe dane (Bank Światowy, Polska, 2015–2025)
│   ├── proba.csv                    fikcyjna próbka z polecenia (test importu)
│   └── dane_testowe.csv             fikcyjne dane testowe 2015–2025
└── postman/
    └── <nazwa-kolekcji>.postman_collection.json
```
`<dostosować do faktycznej struktury repozytorium>`
 
Pliki `proba.csv` i `dane_testowe.csv` zawierają **dane fikcyjne** i służą tylko do testów importu, filtra lat i obsługi brakującej wartości. Prototyp z wczytywaniem plików CSV/XLSX jest zachowany w repozytorium zgodnie z poleceniem.
 
## Jak uruchomić
- **Wersja wdrożona:** otwórz link do dashboardu podany na początku.
- **Lokalnie:** `<uzupełnić po Zadaniu 3, np. otwórz index.html w przeglądarce>`
- **Wymagania:** nowoczesna przeglądarka i dostęp do internetu (dane pobierane z API). Nie są potrzebne klucze ani konta. W repozytorium nie ma sekretów.
## Kolekcja Postmana
Plik: `postman/<nazwa-kolekcji>.postman_collection.json` (eksport v2.1).
 
Kolekcja zawiera dwa żądania GET (`Inflacja`, `Bezrobocie`), każde z:
- opisem parametrów (`format`, `date`) i pól odpowiedzi w zakładce Docs, w tym objaśnieniem kodu wskaźnika i jednostki,
- zapisaną przykładową odpowiedzią,
- trzema testami: status HTTP 200, struktura odpowiedzi (tablica `[metadane, obserwacje]` z wymaganymi polami), typ i zakres pola `value` (liczba lub `null`; inflacja od −5 do 100, bezrobocie od 0 do 40).
## Porównanie danych z API i ze strony Banku Światowego
 
**Cel:** sprawdzenie, czy wartości z API (Postman) zgadzają się z wartościami na stronie data.worldbank.org.
 
**Zakres:** Polska (POL), dane roczne. Do porównania wybrano po dwie obserwacje dla każdego wskaźnika. Dane zaktualizowane przez Bank Światowy: 2026-11-11. Porównanie wykonano: 2026-11-29.
 
| Wskaźnik | Rok | API (Postman) | Strona WB | Różnica (wartość bezwzględna) | Tolerancja | Zgodne |
|---|---|---|---|---|---|---|
| Inflacja | 2019 | 2,227 % | 2,2 % | 0,027 | 0,05 | tak |
| Inflacja | 2023 | 11,529 % | 11,5 % | 0,029 | 0,05 | tak |
| Bezrobocie | 2020 | 3,155 % | 3,2 % | 0,045 | 0,05 | tak |
| Bezrobocie | 2024 | 2,807 % | 2,8 % | 0,007 | 0,05 | tak |
 
Pełne zestawienie z linkami jest w pliku arkusza z porównaniem. `<podać nazwę pliku>`
 
**Źródła na stronie WB:**
- Inflacja: https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?end=2025&locations=PL&start=2015&view=chart
- Bezrobocie: https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS?end=2025&locations=PL&start=2014
**Wniosek:** wartości są zgodne w granicach zaokrąglenia. Strona podaje jedno miejsce po przecinku, a API trzy, więc największa możliwa różnica wynosi 0,05 (tolerancja). Wszystkie zmierzone różnice (od 0,007 do 0,045) mieszczą się w tym przedziale. Do obliczeń w dashboardzie używane są wartości z API, bo są dokładniejsze.
 
**Jednostka, definicja, częstotliwość:**
- Jednostka: oba wskaźniki w %.
- Inflacja: roczna zmiana indeksu cen konsumenckich (CPI), czyli procentowa zmiana kosztu koszyka dóbr i usług kupowanych przez przeciętnego konsumenta względem roku poprzedniego.
- Bezrobocie: odsetek osób w sile roboczej, które nie mają pracy, ale jej szukają i są gotowe ją podjąć (modelowane szacunki ILO).
- Częstotliwość: roczna w obu źródłach.
**Uwaga o niezależności źródeł:** strona i API to to samo źródło (Bank Światowy), więc porównanie sprawdza poprawność pobrania i przepisania danych, a nie niezależność źródeł.
 
## Test dostępu z przeglądarki (GitHub Pages)
Strona testowa: `[https://8vyvs8khrd-code.github.io/<nazwa-repo>/](https://8vyvs8khrd-code.github.io/test-api-genAI-zal/)`
 
Data testu: 2026-11-29. Wynik: przeglądarka pobiera odpowiedź API Banku Światowego bez klucza i bez błędu CORS. Strona wyświetliła dane dla Polski (inflacja, 2025: 3,814 %, 2024: 3,791 %, 2023: 11,529 %), zgodne z Postmanem i plikiem CSV.
 
## Obliczenia
`<uzupełnić po Zadaniu 3>`
 
Planowana miara: zmiana rok do roku w punktach procentowych (pp), bo oba wskaźniki są już stopami procentowymi.
 
**Wzór:** `zmiana_t = wartość_t − wartość_(t−1)`. Jeśli brakuje roku poprzedniego lub bieżącego, wynik jest pusty (brak danych), a nie zero.
 
**Ręczne sprawdzenie (2023 → 2024):**
- Inflacja: 3,791 − 11,529 = **−7,738 pp**.
- Bezrobocie: 2,807 − 2,743 = **+0,064 pp**.
Wynik w aplikacji: `<wpisać po Zadaniu 3>`
 
## Scenariusz demonstracji
`<uzupełnić po Zadaniu 3>`
 
1. **Typowa ścieżka:** otwarcie dashboardu, wczytanie danych z API, zmiana zakresu lat, odczyt przeliczonych wartości i porównanie jednej z nich z obliczeniem ręcznym.
2. **Przypadek błędu:** zablokowanie żądania do `api.worldbank.org` w DevTools (Network → Block request URL), odświeżenie strony, komunikat błędu i przycisk ponowienia.
3. **Brak danych i pusty zakres:** komunikaty dla brakującej wartości (przerwa w linii wykresu) i dla pustego zakresu.
## Wykorzystanie AI
Prototyp i integracja z API zostały zbudowane z pomocą Google AI Studio. Żądania i testy API przygotowano w Postmanie. Asystent AI pomagał w planowaniu, opisach i redakcji dokumentacji. Wyniki sprawdzono ręcznie, a klucze i hasła nie są przechowywane w repozytorium ani w kodzie dostarczanym do przeglądarki (API nie wymaga klucza).
 

## Porównanie danych z API i ze strony Banku Światowego

**Cel:** sprawdzenie, czy wartości pobrane z API (Postman) zgadzają się z wartościami na stronie data.worldbank.org.

**Zakres:** Polska (POL), dane roczne, 2015–2025. Do porównania wybrano po dwie obserwacje dla każdego wskaźnika.

**Daty:** dane zaktualizowane przez Bank Światowy: 2026-11-11 (pole `lastupdated` w odpowiedzi API). Porównanie wykonano: 2026-11-29.

### Wyniki

| Wskaźnik | Rok | API (Postman) | Strona WB | Różnica (wartość bezwzględna) | Tolerancja | Zgodne |
|---|---|---|---|---|---|---|
| Inflacja | 2019 | 2,227 % | 2,2 % | 0,027 | 0,05 | tak |
| Inflacja | 2023 | 11,529 % | 11,5 % | 0,029 | 0,05 | tak |
| Bezrobocie | 2020 | 3,155 % | 3,2 % | 0,045 | 0,05 | tak |
| Bezrobocie | 2024 | 2,807 % | 2,8 % | 0,007 | 0,05 | tak |

Pełne zestawienie wraz z linkami jest w pliku arkusza z porównaniem.

**Źródła na stronie WB:**
- Inflacja: https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?end=2025&locations=PL&start=2015&view=chart
- Bezrobocie: https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS?end=2025&locations=PL&start=2014

### Wniosek
Wartości są zgodne w granicach zaokrąglenia. Strona podaje jedno miejsce po przecinku, a API trzy, więc największa możliwa różnica wynosi 0,05 (tolerancja). Wszystkie zmierzone różnice (od 0,007 do 0,045) mieszczą się w tym przedziale. Do obliczeń w dashboardzie używam wartości z API, bo są dokładniejsze.

### Jednostka, definicja i częstotliwość
- **Jednostka:** oba wskaźniki w procentach (np. 3,8 oznacza 3,8 %). Pole `unit` w odpowiedzi API jest puste, jednostka wynika z definicji wskaźnika.
- **Inflacja** (`FP.CPI.TOTL.ZG`): roczna zmiana indeksu cen konsumenckich (CPI), czyli procentowa zmiana kosztu koszyka dóbr i usług kupowanych przez przeciętnego konsumenta względem roku poprzedniego.
- **Bezrobocie** (`SL.UEM.TOTL.ZS`): odsetek osób w sile roboczej, które nie mają pracy, ale jej szukają i są gotowe ją podjąć. Dane to modelowane szacunki ILO (Międzynarodowej Organizacji Pracy). To inny wskaźnik niż `SL.UEM.TOTL.NE.ZS` (szacunek krajowy).
- **Częstotliwość:** roczna, w obu źródłach.

### Uwaga o niezależności źródeł
Strona i API to to samo źródło (Bank Światowy), więc porównanie sprawdza poprawność pobrania i przepisania danych, a nie niezależność źródeł.




## Źródła danych

### Dane główne: Bank Światowy (World Development Indicators)
Dashboard pokazuje inflację i bezrobocie w Polsce w latach 2015–2025. Dane pochodzą z publicznego API Banku Światowego, które nie wymaga klucza.

| Wskaźnik | Kod | Opis | Jednostka | Częstotliwość |
|---|---|---|---|---|
| Inflacja | `FP.CPI.TOTL.ZG` | Inflacja, ceny konsumenckie (roczna zmiana w %) | % | roczna |
| Bezrobocie | `SL.UEM.TOTL.ZS` | Bezrobocie ogółem (% siły roboczej), modelowane szacunki ILO | % | roczna |

**Adresy żądań:**
- Inflacja: `https://api.worldbank.org/v2/country/POL/indicator/FP.CPI.TOTL.ZG?format=json&date=2015:2025`
- Bezrobocie: `https://api.worldbank.org/v2/country/POL/indicator/SL.UEM.TOTL.ZS?format=json&date=2015:2025`

**Opis parametrów i pól odpowiedzi** znajduje się w kolekcji Postmana (zakładka Docs każdego żądania). Data ostatniej aktualizacji danych według API: 2026-11-11 (pole `lastupdated`).

**Dokumentacja API:** https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation

**Strony wskaźników:**
- Inflacja: https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG?locations=PL
- Bezrobocie: https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS?locations=PL

**Licencja:** dane Banku Światowego są udostępniane na otwartej licencji (CC BY 4.0). Źródło należy podawać przy ich wykorzystaniu.

### Pliki z danymi w repozytorium (prototyp)
- `data/dane_world_bank.xlsx`: prawdziwe dane (Bank Światowy, Polska, 2015–2025) w formacie `data, wskaznik, wartosc, jednostka`. Utworzone z odpowiedzi API i użyte do prototypu oraz porównania.
- `data/proba.csv`: fikcyjna próbka z polecenia, służy tylko do testu importu.
- `data/dane_testowe.csv`: fikcyjne dane testowe (2015–2025), służą tylko do testu importu, filtra lat i brakującej wartości.

### Dodatkowe źródło porównawcze
Do sprawdzenia zgodności wartości użyłem strony data.worldbank.org (to samo źródło co API). Szczegóły w sekcji „Porównanie danych z API i ze strony Banku Światowego”.

### Narzędzia
Prototyp i integrację API zbudowano w Google AI Studio. Żądania i testy API przygotowano w Postmanie (kolekcja w repozytorium).

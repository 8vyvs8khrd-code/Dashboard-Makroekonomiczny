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

# todo — Todoist TUI

Interaktiv terminal-klient til Todoist. Navigér, opret og afslut opgaver direkte fra terminalen.

## Installation

### 1. Installer Bun

Kræver [Bun](https://bun.sh) som runtime. Har du det ikke, installér det med:

```bash
curl -fsSL https://bun.sh/install | bash
```

Genåbn terminalen (eller kør `source ~/.zshrc`) så `bun` er tilgængeligt i PATH.

### 2. Installér dependencies

```bash
cd todoist-cli
bun install
```

### 3. Registrér `todo`-kommandoen globalt

```bash
bun link
```

`bun link` opretter `todo`-kommandoen globalt via `~/.bun/bin/todo`.

## Opsætning

Sæt din Todoist API-token som miljøvariabel:

```bash
export TODOIST_API_TOKEN=din_token_her
```

Tokenen finder du under **Todoist → Indstillinger → Integrationer → API-token**.

Alternativt kan du gemme den i en config-fil:

```json
// ~/.config/todo-cli/config.json
{
  "token": "din_token_her"
}
```

## Konfiguration

Config-filen ligger på `~/.config/todo-cli/config.json` og understøtter følgende indstillinger:

### Tekstfarve baseret på label

Med `textColorMappings` kan du farvelægge opgavers titeltekst i listen baseret på hvilke labels opgaven har. Angiv en eller flere labels og en hex-farve:

```json
{
  "token": "din_token_her",
  "textColorMappings": [
    {
      "label": ["bbvol"],
      "textColor": "#cc0000"
    },
    {
      "label": ["10013da", "8903da"],
      "textColor": "#cc6666"
    }
  ]
}
```

- Hvert element i `textColorMappings` matcher hvis opgaven har **mindst ét** af de angivne labels.
- Den **første** matchende regel bruges (rækkefølgen i listen har betydning).
- Forfaldne opgaver vises med 🙈 og fed tekst — label-farven gælder stadig.
- Farver angives som hex-koder, f.eks. `"#cc0000"`.

## Brug

```
todo [--filter <filter>] [--sort <sortering>]
```

### Eksempler

```bash
todo                              # Alle opgaver, sorteret efter forfaldsdato
todo --filter today               # Kun opgaver der forfalder i dag
todo --filter "Mit Projekt"       # Kun opgaver i et navngivet projekt
todo --sort priority              # Alle opgaver, sorteret efter prioritet
todo -f today -s priority         # Dagens opgaver sorteret efter prioritet
```

### Flags

| Flag | Kort | Beskrivelse |
|------|------|-------------|
| `--filter <værdi>` | `-f` | Filtrér opgaver. Værdier: `today` eller et projektnavn |
| `--sort <værdi>` | `-s` | Sorteringsrækkefølge: `date` (default) eller `priority` |

## Tastaturgenveje

### Listevisning

| Tast | Handling |
|------|----------|
| `↑` / `↓` | Naviger op/ned i listen |
| `Enter` | Åbn detaljevisning for valgt opgave |
| `a` | Tilføj ny opgave |
| `c` | Marker valgt opgave som fuldført |
| `d` | Slet valgt opgave |
| `q` / `Esc` | Afslut programmet |

### Detaljevisning

| Tast | Handling |
|------|----------|
| `Esc` | Gå tilbage til listen |

### Tilføj opgave

| Tast | Handling |
|------|----------|
| `Enter` | Gem og opret opgaven |
| `Esc` | Annullér og gå tilbage |

Opgaven skrives i ét felt med inline-syntax. Brug `#` og `@` for at få en søgbar dropdown over projekter og labels:

| Tast | Handling |
|------|----------|
| `#` | Åbn projektdropdown |
| `@` | Åbn labeldropdown |
| `↑` / `↓` | Navigér dropdown |
| `Enter` | Vælg markeret element |
| `Esc` | Luk dropdown |

#### Syntaks

```
Opgavetitel #Projekt @label p1 imorgen
```

| Token | Beskrivelse | Eksempel |
|-------|-------------|---------|
| `#Projekt` | Tildel projekt (med autocomplete) | `#Arbejde` |
| `@label` | Tilføj label (med autocomplete) | `@email` |
| `p1` – `p4` | Prioritet (p1 = højest) | `p2` |
| Datoord | Forfaldsdato | se nedenfor |

#### Datoord

Både dansk og engelsk natursprog understøttes:

| Dansk | Engelsk |
|-------|---------|
| `idag` | `today` |
| `imorgen` | `tomorrow` |
| `iovermorgen` | `day after tomorrow` |
| `næste` | `next` |
| `mandag` – `søndag` | `monday` – `sunday` |
| `uge` | `week` |
| `måned` | `month` |

Eksempel: `Køb mælk #Indkøb @errands p2 imorgen`

### Bekræftelsesdialog (fuldført/slet)

| Tast | Handling |
|------|----------|
| `y` | Bekræft |
| `n` / `Esc` | Annullér |

## Visning

Opgaver markeres visuelt efter tilstand:

- **Forfalden** — fed tekst med 🙈 foran indholdet
- **Prioritet** — farvekodet indikator: rød (p1), gul (p2), blå (p3), grå (p4)

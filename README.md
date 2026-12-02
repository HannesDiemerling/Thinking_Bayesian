# Denke Bayesianisch

Interactive, self-paced workshop on Bayesian reasoning, in German.
Workshop 03 of the [Beyond p-values](https://hannesdiemerling.github.io/Frequent-Reformation/) series.

**Start the workshop:** https://hannesdiemerling.github.io/Thinking_Bayesian/

Seven short chapters follow one running example, SmartRail, a fictional pilot
system of Deutsche Bahn meant to reduce delays of ICE trains. Chapter 1 estimates its punctuality rate from observed
trips, chapter 2 evaluates its fault alarms with Bayes' theorem, and chapters 3
to 7 estimate the delay reduction it achieves from a few test runs. Every
chapter combines a short explanation with an app that runs in the browser. No
installation is needed.

| Chapter | Topic |
|---|---|
| 1 | Wahrscheinlichkeitsbegriffe (concepts of probability) |
| 2 | Das Bayes-Theorem |
| 3 | Der Prior |
| 4 | Die Likelihood |
| 5 | Der Posterior |
| 6 | Vorhersagen (predictions) |
| 7 | Numerische Berechnung (numerical computation) |

## Structure

- `index.qmd`: start page
- `chap1.qmd` to `chap7.qmd`: one chapter each; the app code sits in the
  `shinylive-python` block of the chapter
- `_quarto.yml`: site configuration and sidebar
- `bp-workshop.scss`, `styles.css`, `assets/`: shared design of the three workshops
  (identical in all three repositories except for the accent colour line in
  `bp-workshop.scss`); `assets/` holds the logo, the Inter font and a small script
- `begriffe.qmd`: glossary page
- `.github/workflows/publish.yaml`: build and deployment

## Build locally

The site is a [Quarto](https://quarto.org) website. The apps are written in
Python with Shiny and embedded with the Shinylive extension. The workflow
builds with Python 3.11.

```bash
pip install -r requirements.txt
quarto add quarto-ext/shinylive
quarto preview
```

`quarto render` writes the site to `_site/`. `quarto add` installs the
extension into `_extensions/`, which is not part of the repository.

Every push to `main` publishes the site to GitHub Pages.

## License

Code: MIT (see `LICENSE`). Texts and figures: CC BY 4.0 (see `LICENSE-TEXTE.md`).

## Author

Hannes Diemerling ([GitHub](https://github.com/HannesDiemerling), ORCID [0009-0002-6027-9181](https://orcid.org/0009-0002-6027-9181))

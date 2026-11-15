# Denke Bayesianisch (Thinking Bayesian)

Interactive, self-paced workshop on Bayesian reasoning, in German.
Workshop 03 of the [Beyond p-values](https://hannesdiemerling.github.io/Frequent-Reformation/) series.

**Start the workshop:** https://hannesdiemerling.github.io/Thinking_Bayesian/

Seven short chapters follow one running example, SmartRail, a train control
system on a pilot route. Chapter 1 estimates its punctuality rate from observed
trips, chapter 2 evaluates its fault alarms with Bayes' theorem, and chapters 3
to 7 estimate the delay reduction it achieves from a few test runs. Every
chapter combines a short explanation with an app that runs in the browser. No
installation is needed.

| Chapter | Topic |
|---|---|
| 1 | Wahrscheinlichkeitsbegriffe (concepts of probability) |
| 2 | Das Bayes Theorem |
| 3 | Der Prior |
| 4 | Die Likelihood |
| 5 | Der Posterior |
| 6 | Vorhersagen (predictions) |
| 7 | Numerische Berechnung (numerical computation) |

## Build locally

The site is a [Quarto](https://quarto.org) website. The apps are written in
Python with Shiny and embedded with the Shinylive extension.

```bash
pip install -r requirements.txt
quarto add quarto-ext/shinylive
quarto preview
```

`quarto render` writes the site to `_site/`. The Shinylive extension is not
committed; `quarto add` installs it into `_extensions/`.

Every push to `main` builds the site with the workflow in
`.github/workflows/publish.yaml` and deploys it to GitHub Pages.

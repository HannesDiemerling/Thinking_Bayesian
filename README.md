# Denke Bayesianisch (Thinking Bayesian)

Interactive, self-paced workshop on Bayesian reasoning, in German.
Workshop 03 of the [Beyond p-values](https://hannesdiemerling.github.io/Frequent-Reformation/) series.

**Start the workshop:** https://hannesdiemerling.github.io/Thinking_Bayesian/

Seven short chapters follow one running example, a train control system whose
true punctuality rate is inferred from single observations. Every chapter
combines a short explanation with an app that runs in the browser. No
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

Every push to `main` publishes the site to GitHub Pages.

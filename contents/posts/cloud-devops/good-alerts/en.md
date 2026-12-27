---
title: "Alerts That Deserve to Wake You Up"
description: "Forty alarms a week, and the important one drowns. How to alert on what users feel, calculate with an error budget, and test an alarm before the night does."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [devops, alerting, slo, on-call]
draft: true
---

3:12. The phone: "CPU at 91 % on node-7." You get up, open the laptop, look. Everything is fast, no user notices anything. At 3:40, you are back in bed. At 4:15, the same again.

After three weeks, you put the phone on silent at night. And in the fourth week, the shop is really down.

An alarm is a **request to a person to do something now**. Every one that is not worth it takes away weight from the others. This post is about how to get to a few good ones.

You need [Prometheus and Grafana](/en/cloud-devops/prometheus-and-grafana/), and [Monitoring Basics](/en/cloud-devops/monitoring-basics/) for the first alarm rules.

## Symptoms, not causes

| Cause | Symptom |
|---|---|
| CPU at 91 % | The answers are slow |
| A pod was restarted | Requests fail |
| Replica is 40 s behind | Users see old data |

There are a hundred causes, and you will never think of all of them. There are only a few symptoms: **it does not answer, it answers wrongly, it answers too slowly**. If you alert on these, you also catch the cause that nobody foresaw. The causes belong on the dashboard, where you look **after** you have been woken.

The exception: something that will certainly become a disaster, and still gives you time. "The disk will be full in four hours" or "the certificate expires in seven days". The second belongs in a ticket, and not in the night.

## How bad is bad? The error budget

"More than 5 % errors for 5 minutes" is a beginning, but why 5 %? Begin with a goal (**SLO**): *99.9 % of the requests in 30 days succeed.* From it follows what may go wrong: 0.1 %. That is the **error budget**.

Now the question is no longer "are there errors?", but: **"How fast are we using up the budget?"**

```text
Burn rate = error share ÷ allowed share

0.1 %  → 1      the budget lasts exactly 30 days
1.44 % → 14.4   2 % of the monthly budget are gone in one hour
10 %   → 100    everything is gone in 7 hours
```

From this come three levels that Google recommends in its workbook:

| Burn rate | Over | Used up | Reaction |
|---|---|---|---|
| 14.4 | 1 hour | 2 % | Wake somebody |
| 6 | 6 hours | 5 % | Wake somebody |
| 1 | 3 days | 10 % | Ticket, during the day |

### Two windows

One hour alone has a disadvantage: when the failure is over, the alarm keeps ringing for nearly an hour, because the bad minutes are still in the window. So you add a **short** window: only if it was bad for one hour **and** is still bad now.

```yaml title="rules.yml"
groups:
  - name: shop
    rules:
      - record: shop:error_ratio:rate5m
        expr: sum(rate(http_requests_total{job="shop", status=~"5.."}[5m])) / sum(rate(http_requests_total{job="shop"}[5m]))
      - record: shop:error_ratio:rate1h
        expr: sum(rate(http_requests_total{job="shop", status=~"5.."}[1h])) / sum(rate(http_requests_total{job="shop"}[1h]))
      - alert: ShopBurnsErrorBudget
        expr: shop:error_ratio:rate1h > 14.4 * 0.001 and shop:error_ratio:rate5m > 14.4 * 0.001
        labels: { severity: page }
        annotations:
          summary: "{{ $value | humanizePercentage }} of the requests to the shop fail"
          runbook: https://wiki.example.com/shop-errors
```

`14.4 * 0.001` is the burn rate times the allowed share.

## Test the alarm

Do you know whether your alarm works? Usually, one finds out when it is needed. But rules are code, and `promtool` can test them:

```yaml title="test.yml"
rule_files: [rules.yml]
evaluation_interval: 1m
tests:
  - name: a short hiccup wakes nobody
    interval: 1m
    input_series:
      - series: 'http_requests_total{job="shop", status="200"}'
        values: '0+1000x120'
      - series: 'http_requests_total{job="shop", status="500"}'
        values: '0x60 100 200 200x60'
    alert_rule_test:
      - eval_time: 65m
        alertname: ShopBurnsErrorBudget
        exp_alerts: []
  - name: a real failure does
    interval: 1m
    input_series:
      - series: 'http_requests_total{job="shop", status="200"}'
        values: '0+1000x120'
      - series: 'http_requests_total{job="shop", status="500"}'
        values: '0x60 100+100x60'
    alert_rule_test:
      - eval_time: 75m
        alertname: ShopBurnsErrorBudget
        exp_alerts:
          - exp_labels: { severity: page }
            exp_annotations:
              summary: "2.439% of the requests to the shop fail"
              runbook: https://wiki.example.com/shop-errors
```

```bash
docker run --rm -v $PWD:/p -w /p --entrypoint promtool prom/prometheus:v3.17.0 test rules test.yml
```

```text
  SUCCESS
```

The first test says: two bad minutes, then everything is fine again. **Nobody** is woken. The second: about a tenth of the requests has been failing for 15 minutes. **Somebody** is woken. And at the same time, the test checks the text of the message. Such a test belongs in the CI.

Also test the **whole way** from time to time: does a test alarm really reach the phone? Does it ring in silent mode?

## What belongs in the message

```text title="Bad"
[FIRING] HighErrorRate instance=10.2.3.4:9090 job=kubernetes-pods value=0.0243
```

```text title="Good"
2.4 % of the requests to the shop fail (allowed: 0.1 %). Since 03:05.
Users cannot pay.
Dashboard: …   What to do: …   Last release: 02:58
```

Who reads this has been asleep until ten seconds ago. The link **"What to do"** (a runbook) is the most important one. It does not have to be long:

1. How do I see how bad it is?
2. What was changed last? How do I go back?
3. The two or three known causes, each with a command
4. Whom do I wake next?

An alarm without a runbook does not go live.

## Three ways, and no more

```mermaid title="Every message has exactly one place"
flowchart TD
  A["Something is noticed"] --> B{"Do users notice it,<br/>now or soon?"}
  B -- "yes" --> C{"Can somebody<br/>do something?"}
  C -- "yes" --> P["Phone"]
  C -- "no" --> T["Ticket: change it"]
  B -- "no" --> D{"Does somebody<br/>have to do something?"}
  D -- "this week" --> T
  D -- "no" --> X["Dashboard, no message"]
```

The chat channel "alerts" with 300 messages a day is not a fourth way, but a grave.

**Alertmanager** helps with the volume: `group_by` makes one message out of 40 similar ones. `inhibit_rules` keeps quiet about the consequences if the cause is already being reported. A **silence** switches off an alarm during planned work, always with an end.

## Look after them, every week

For ten minutes, go through all the alarms of the last week together:

| Question | If no |
|---|---|
| Did somebody have to do something? | Delete, or make a ticket of it |
| Was the text clear? | Rewrite it |
| Would we rather have known earlier? | Change the limit or the window |
| Can the reaction be automated? | (If yes: do it) |

A good value to aim for: **no more than two incidents per shift**. If there are more, nobody has time to remove the causes, and it gets worse.

Whoever is on call must have the right to **delete** an alarm. And on call needs a fair arrangement: a rota, a deputy, time off after a bad night.

## Where do you begin?

If you have 60 alarms today and nobody knows which ones matter:

1. Write down the three things that users have to be able to do: open, log in, pay.
2. For each, one alarm on errors and one on slowness.
3. One for "nothing comes in at all": zero requests also means zero errors.
4. Move all the old ones to "ticket" for two weeks.
5. What did nobody miss? Delete it.

From outside, an additional check from another network asks whether the shop can be reached. Your own monitoring does not notice if the whole data centre is gone.

## Common mistakes

- **Alarms on CPU and memory.**
- **A goal of 100 %.** Then every single error is an alarm.
- **An alarm for every person**, "so that everybody knows". Then nobody feels responsible.
- **Never removing one**, out of fear.
- **Little traffic:** with 20 requests an hour, one error is already 5 %. There, take longer windows or a fixed number.

## Summary

- An alarm is a request to a person to act now. Everything else is a ticket or a chart.
- Alert on what users feel, and not on causes.
- The burn rate says how fast the budget is running out. Two windows prevent false and lasting alarms.
- Test the rules like code, and the whole way to the phone.
- Look through them every week, and delete.

## Check yourself

> [!QUESTION] The CPU is at 95 %, and all requests are fast. What should happen?
>
> - [ ] Wake somebody
> - [x] Nothing at night, it can be seen on the dashboard
> - [ ] Restart the server automatically
>
> A busy processor is not a problem as long as nobody has to wait. If it became one, the alarm on slowness would come.

> [!QUESTION] The goal is 99.9 %. At the moment, 1 % of the requests fail. How high is the burn rate?
>
> - [ ] 1
> - [ ] 99
> - [x] 10
>
> 1 % divided by the allowed 0.1 % is 10. So the budget for 30 days would be used up in 3 days.

> [!QUESTION] What does the second, short window do?
>
> - [x] The alarm ends soon after the failure is over
> - [ ] It makes the alarm come later
> - [ ] It saves memory
>
> Both must be bad. If the last 5 minutes are fine, there is nothing to do, although the hour as a whole still looks bad.

> [!QUESTION] An alarm rang five times this week, and nobody ever had to do anything. What do you do?
>
> - [ ] Leave it, better safe than sorry
> - [ ] Send it to more people
> - [x] Delete it, or turn it into a ticket
>
> It teaches people to ignore alarms. That is more dangerous than its absence.

**Next:** the alarm was real. What do you do in the first hour? [Incident Response](/en/cloud-devops/incident-response/).

**Read more:** Google's workbook on [alerting on SLOs](https://sre.google/workbook/alerting-on-slos/).

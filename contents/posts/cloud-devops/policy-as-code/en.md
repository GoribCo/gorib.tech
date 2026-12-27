---
title: "Policy as Code"
description: "'Databases must not be reachable from the internet' is in a PDF that nobody reads. How to turn it into a check that answers in seconds, at which of four places it belongs, and how to introduce it without stopping everybody."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [cloud-devops, security, policy, automation]
draft: true
---

In the security guideline, on page 14, it says: "Databases must not be publicly reachable." On Tuesday, somebody creates a test database and makes it public "for a moment", because it is easier. In the audit half a year later, somebody finds it. Or somebody else finds it first.

The rule was right. It was only in a place where nobody is when they make the mistake. *Policy as code* moves it there: as a small program that looks at every change and answers in seconds. It is versioned, tested and reviewed like all other code.

## A rule, tried out

Terraform can output its plan as JSON. In this plan, three databases are changed. The rules for it are written in *Rego*, the language of Open Policy Agent (OPA):

```rego title="database.rego"
package main

databases := [r | some r in input.resource_changes; r.type == "aws_db_instance"]

deny contains msg if {
	some db in databases
	db.change.after.publicly_accessible
	msg := sprintf("%s is reachable from the internet. Set publicly_accessible = false.", [db.address])
}

deny contains msg if {
	some db in databases
	db.change.after.storage_encrypted == false
	msg := sprintf("%s is not encrypted. Set storage_encrypted = true.", [db.address])
}

deny contains msg if {
	some db in databases
	"delete" in db.change.actions
	msg := sprintf("%s would be deleted. If this is intended, ask team-platform.", [db.address])
}

warn contains msg if {
	some db in databases
	db.change.after != null
	not db.change.after.tags.owner
	msg := sprintf("%s has no owner tag.", [db.address])
}
```

`conftest`, a small tool around it, applies them:

```bash
terraform show -json plan.out > plan.json
conftest test plan.json --policy policy/
```

```text
WARN - team.tf.json - main - aws_db_instance.test has no owner tag.
FAIL - team.tf.json - main - aws_db_instance.customers would be deleted. If this is intended, ask team-platform.
FAIL - team.tf.json - main - aws_db_instance.test is not encrypted. Set storage_encrypted = true.
FAIL - team.tf.json - main - aws_db_instance.test is reachable from the internet. Set publicly_accessible = false.

4 tests, 0 passed, 1 warning, 3 failures, 0 exceptions
```

The first line of the rule reads like this: *There is a message if there is a database that …* Every rule finds **all** violations at once, not only the first.

Look at the messages: which resource, what is wrong, how do you repair it. That is half the success. Whoever only reads "policy violation" will look for a way around it.

And the third rule contains no security at all, but experience: a database that would be **deleted** should be seen by somebody. Such rules prevent more trouble than most of those from the PDF.

### Rules need tests

A wrong rule stops 40 teams. So:

```rego title="database_test.rego"
package main

plan(after) := {"resource_changes": [{"address": "db", "type": "aws_db_instance", "change": {"actions": ["create"], "after": after}}]}

test_private_encrypted_is_fine if {
	count(deny) == 0 with input as plan({"publicly_accessible": false, "storage_encrypted": true})
}

test_public_is_denied if {
	count(deny) == 1 with input as plan({"publicly_accessible": true, "storage_encrypted": true})
}
```

`conftest verify` runs them. For each rule, at least one case that is fine and one that is not.

## Four places

```mermaid title="The earlier, the cheaper. The later, the safer"
flowchart LR
  A["1. Editor and<br/>before the commit"] --> B["2. Pull request<br/>and pipeline"] --> C["3. At the entrance<br/>(cloud, Kubernetes)"] --> D["4. Afterwards,<br/>regularly"]
```

| Place | Good for | Weakness |
|---|---|---|
| 1. Locally | Answer in seconds | Can be skipped |
| 2. Pipeline | Friendly, with an explanation, before anything happens | Does not see changes by hand |
| 3. Entrance | **Nobody** gets past, no matter which way they came | Late, and dangerous if it fails |
| 4. Afterwards | Finds old things and drift | It has already happened |

For the really important rules, take **2 and 3**: the pipeline explains it early, and the entrance guarantees it. For the rest, 2 is enough. And 4 always runs, since rules apply to what already existed too.

### At the entrance of Kubernetes

Since version 1.30, Kubernetes has been able to do this without any additional software, with *ValidatingAdmissionPolicy* and the small language CEL:

```yaml title="limits-required.yml"
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: memory-limit-required
spec:
  matchConstraints:
    resourceRules:
      - apiGroups: ["apps"]
        apiVersions: ["v1"]
        operations: ["CREATE", "UPDATE"]
        resources: ["deployments"]
  validations:
    - expression: >-
        object.spec.template.spec.containers.all(c,
          has(c.resources) && has(c.resources.limits) && 'memory' in c.resources.limits)
      message: "Every container needs a memory limit. See https://platform.example.com/size"
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: memory-limit-required
spec:
  policyName: memory-limit-required
  validationActions: [Warn, Audit]     # later: [Deny]
  matchResources:
    namespaceSelector:
      matchExpressions:
        - { key: kubernetes.io/metadata.name, operator: NotIn, values: [kube-system] }
```

The rule and its **use** are separate. So you can first only warn, and later deny, or only in certain namespaces.

If you need more, for example check signatures of images, change things automatically or compare several objects, there are Kyverno (rules as YAML) and OPA Gatekeeper (Rego). Begin with what is built in.

And in the cloud: AWS, Azure and Google have such limits themselves, for whole accounts. "Nobody in this account can switch off the log." They apply even if somebody has admin rights. ([Landing Zones](/en/cloud-devops/landing-zones/))

> [!WARNING]
> If a check at the entrance is its own service and does not answer, what happens? With "deny", nothing can start any more, not even the repair. With "let through", the protection is gone, exactly when somebody attacks. Decide this for each rule. And always exclude the system's own namespaces, otherwise the cluster locks itself out.

## Which rules?

Few. For each one, you should be able to answer: **what has happened, or would happen, without it?** Good first ones:

- Databases and storage not public
- Encryption on
- No container as root, no `privileged`
- Memory limit set
- Images only from our own registry
- An owner on everything that costs money
- No deletion of databases without a second person
- No machines over a certain price without asking

Compare: "Names of resources must begin with a small letter and contain the cost centre." That annoys everybody every day, and protects nobody. Whoever fills the list with such things loses the trust for the important ones.

If you can solve something in the [template](/en/cloud-devops/golden-paths/), solve it there. The best rule is the one that never triggers, because the simple way is already right.

## Introduce without war

You switch on a rule, and 30 pipelines are red. The next day, there is a meeting, and the rule is gone. Better:

1. **Only count.** Let it run over everything that exists. How many violations? Are they real?
2. **Repair the rule.** A tenth of the hits is usually nonsense. Every false alarm costs trust.
3. **Warn**, with a date: "From 1 March, this will be blocked."
4. **Help:** the 30 places as finished pull requests, if possible.
5. **Block for new things.** The old ones get an exception with an end date.
6. **Work off the exceptions.**

Between 1 and 5, there are usually a few weeks. For something that is burning, a day.

## Exceptions

There will be some, and that is right. The question is whether they are visible:

```yaml title="exceptions.yml"
- rule: database-public
  resource: aws_db_instance.partner_demo
  reason: Partner tests until the trade fair, only made-up data
  approved: security-team
  until: 2027-03-15
```

In Git, by pull request, with an **end date**. After this, the rule applies again by itself. An exception without an end is a new rule that nobody has decided.

And look at the number: if a rule has 40 exceptions, the rule is wrong and not the 40.

## Who writes the rules?

Security knows **what** must not happen. The platform team knows how to check it. The teams know what it does to their everyday life. A new rule is a pull request that all three look at, with an example of a violation, a test and the text of the message.

Whoever wants a rule also takes care of the questions about it. This limits the number in a natural way.

## Evidence for auditors

A pleasant side effect. "How do you make sure that all databases are encrypted?" Before: 40 screenshots. Now: here is the rule, here are its tests, here is the log since January, here are the two exceptions with a reason. Many standards ask for exactly that. ([NIST CSF and ISO 27001](/en/security/nist-csf-and-iso-27001/))

## Common mistakes

- **Blocking from the first day.**
- **Messages without a way to repair.**
- **80 rules**, 70 of which are taste.
- **Rules without tests.**
- **Only checking at the entrance**, so that people find out after 20 minutes.
- **Exceptions without an end.**
- **Believing that rules replace good templates.**

## Summary

- A rule only helps where and when the mistake is made. As code, it answers in seconds.
- The pipeline explains early, the entrance guarantees, and a regular run finds old things.
- Few rules, each with a reason, tests and a message that helps.
- First count, then warn, then block for new things.
- Exceptions are visible, have a reason and an end date.

## Check yourself

> [!QUESTION] A new rule would affect 30 existing services. What do you do first?
>
> - [ ] Switch it on so that everybody acts quickly
> - [x] Only let it count, look at the hits, and correct false alarms
> - [ ] Drop the rule
>
> Then you know how large the problem is, and whether the rule is right. After that come a warning with a date, and help.

> [!QUESTION] Why check in the pipeline **and** at the entrance of the cluster?
>
> - [ ] Because one of the two is often broken
> - [ ] So that it takes longer
> - [x] The pipeline explains early, and the entrance also catches what came another way
>
> Somebody can change something by hand or use another pipeline. At the entrance, everybody has to come through.

> [!QUESTION] What makes a good message of a rule?
>
> - [x] What is wrong, where, how to repair it, and why the rule exists
> - [ ] The number of the paragraph in the guideline
> - [ ] As short as possible: "denied"
>
> The person wants to go on. If the message says how, the rule is a help and not an obstacle.

> [!QUESTION] A rule has 40 permanent exceptions. What does that mean?
>
> - [ ] The teams are undisciplined
> - [x] The rule probably does not fit reality, and should be changed
> - [ ] There should be 40 more checks
>
> Exceptions are feedback. If a lot of people need a way around, there is something wrong with the way.

**Next:** one cluster is under control. And what about twelve? [Many Clusters, Many Teams: Kubernetes at Scale](/en/cloud-devops/kubernetes-at-scale/).

**Read more:** [Validating Admission Policy](https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/) in the Kubernetes documentation, and the documentation of [Open Policy Agent](https://www.openpolicyagent.org/docs).

# Retrospective

<!-- 150 to 400 words each, in your own words. Keep notes as things happen. -->

## 1. The hardest bug, and how I found it
On 21 December, the automated accessibility check failed on the new results page. It said the grey-green text had a contrast of 4.27 against the pale green background, below the required 4.5. My first thought was that the colours were too light.

The clue was in the error itself. It reported the text colour as `#567068`, which isn't in our design. The real colour is `#47615a`, and its contrast is 5.36, which passes. So the colours were fine, and something was changing them while the check ran.

That something was my own animation. The results fade in, and the check had measured half-transparent text, blended with the background. The test now waits until every animation has finished.

I thought it was solved, but I had only fixed one test file. The next day my new sharing tests passed on my computer and failed on GitHub, this time with a contrast of 3.34. It was the same bug. GitHub's machine reached the check at a different point in the fade.

The second fix was better. Every browser test now uses one shared function that waits for the animations before checking, so a new test can't forget to.

I learned two things. When a test reports a value I never wrote, I should ask where it came from before changing anything. And a bug that depends on timing isn't fixed because it passes on my machine.

## 2. A decision I reversed, and what changed my mind
I planned and built the plain-English intake on Claude Haiku 5.5. It was a small model doing a small job, at a fraction of a cent per description, and all its tests passed.

What changed my mind was going live. The Claude API needs paid credit, and my plan didn't include any. On 22 December I moved the intake to Gemini's free tier.

It wasn't a free swap. Google may use what visitors type, and its reviewers may read it. I accepted that because CostLens has no real customers yet. The page says it next to the box, and asks people to leave out names, customer data and anything confidential. Google's terms also don't allow the free tier for visitors in the EEA, Switzerland or the UK, so the AI box is off there and they fill in the form by hand.

It was slow and unreliable at times too. 3 of my first 17 real calls failed because Google was busy, so I added retries and later raised the time limit from 8 to 20 seconds.

The switch was manageable because the AI only fills in the form. Its answer goes through the same schema check whichever model wrote it, and the cost maths never touches it.

## 3. How the intake prompt evolved
The input that broke it was the brief's own example: "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."

The first version read it well enough to look right, but got two things wrong. It left "can wait up to 24 hours" blank for the nightly job, so the visitor would have missed the batch discount. It also marked 200,000 a month as something the visitor had stated. They hadn't: it could mean 200,000 a night, which is 30 times more.

I added two rules. A nightly, overnight or scheduled job can wait. A count with no time period is marked as estimated, so the visitor is asked to check it.

A third problem is only partly fixed. For "the same 3,000 word handbook, plus a short question", the repeated share came back as 0.95 on one run and blank on the next. I told the prompt to turn words into tokens first, with a worked example. It still gave 0.75 in 2 of 6 runs. That is too low rather than too high, so it understates the saving, and the page marks it as estimated.

## 4. How I used AI coding tools
TODO: which ones, for what, what I didn't trust them with, and one time they were wrong and I caught it.

## 5. Self-rating
<!-- 1 to 10, with one sentence of reasoning each. -->
- **Discipline:** TODO
- **Code quality:** TODO
- **Design sense:** TODO
- **Problem-solving:** TODO
- **Product thinking:** TODO

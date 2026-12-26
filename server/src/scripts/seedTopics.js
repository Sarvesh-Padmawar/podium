import 'dotenv/config';
import mongoose from 'mongoose';
import Topic from '../models/Topic.js';

const researchTopics = [
  {
    text: 'Dunning-Kruger effect',
    questions: [
      'How do people judge their skill when they have limited expertise?',
      'How do researchers separate poor calibration from measurement artifacts?',
      'When can feedback improve self-assessment without reinforcing overconfidence?',
    ],
  },
  {
    text: 'Ben Franklin effect',
    questions: [
      'Why might doing a favor change how someone feels about its recipient?',
      'What evidence tests whether this effect holds across different situations?',
      'When could asking for help strengthen or strain a relationship?',
    ],
  },
  {
    text: 'Cognitive dissonance',
    questions: [
      'How can conflicting beliefs and actions create psychological discomfort?',
      'Which experiments test attitude changes after choices or effort?',
      'When does dissonance explain rationalization, and what alternatives exist?',
    ],
  },
  {
    text: 'Spotlight effect',
    questions: [
      'Why do people sometimes overestimate how much others notice them?',
      'How have researchers measured this bias in social settings?',
      'When might audience size or familiarity change its strength?',
    ],
  },
  {
    text: 'Paradox of choice',
    questions: [
      'How can a larger menu make choosing feel more difficult?',
      'What experiments distinguish choice overload from ordinary decision fatigue?',
      'Which interface designs help without removing meaningful options?',
    ],
  },
  {
    text: 'Confirmation bias',
    questions: [
      'How do prior beliefs shape which information people seek and remember?',
      'What study designs can detect selective interpretation of evidence?',
      'Which review practices reduce bias without ignoring useful expertise?',
    ],
  },
  {
    text: 'Availability heuristic',
    questions: [
      'How does ease of recall influence estimates of likelihood?',
      'How do researchers test recall effects against actual event rates?',
      'When is quick recall useful, and when can it distort risk judgments?',
    ],
  },
  {
    text: 'Illusion of transparency',
    questions: [
      'Why might speakers overestimate how clearly others read their emotions?',
      'What experiments compare perceived visibility with observers’ judgments?',
      'How could this gap affect interviews, negotiations, or public speaking?',
    ],
  },
  {
    text: 'Loss aversion',
    questions: [
      'Why can losing an amount feel different from gaining the same amount?',
      'How do researchers measure loss aversion across choices and contexts?',
      'When does loss framing help explain saving, pricing, or policy responses?',
    ],
  },
  {
    text: 'Anchoring effect',
    questions: [
      'How can an initial number shape later estimates or negotiations?',
      'Which experiments separate anchoring from deliberate adjustment?',
      'When does an anchor provide useful context rather than distortion?',
    ],
  },
  {
    text: 'Zeigarnik effect',
    questions: [
      'Why might unfinished tasks stay active in memory?',
      'How consistent are modern findings on interrupted-task recall?',
      'When can reminders help task completion without adding mental load?',
    ],
  },
  {
    text: 'Halo effect',
    questions: [
      'How can one favorable trait influence judgments about unrelated traits?',
      'What methods reveal halo effects in hiring or performance ratings?',
      'Which structured evaluations can reduce this bias in practice?',
    ],
  },
  {
    text: 'IKEA effect',
    questions: [
      'Why can people value an item more after helping create it?',
      'How do studies distinguish effort-based value from selection effects?',
      'When does co-creation improve engagement, and when does it waste effort?',
    ],
  },
  {
    text: 'Framing effect',
    questions: [
      'How can equivalent descriptions lead to different choices?',
      'How do experiments verify that framed options are mathematically equivalent?',
      'What safeguards make health or financial messages clearer?',
    ],
  },
  {
    text: 'Hedonic adaptation',
    questions: [
      'How do emotional responses to life changes shift over time?',
      'What evidence tracks well-being before and after major events?',
      'Which changes resist adaptation, and how reliable are those findings?',
    ],
  },
  {
    text: 'Sunk cost fallacy',
    questions: [
      'Why can past spending influence a choice that should use future costs?',
      'How do experiments separate sunk-cost effects from commitment signals?',
      'What decision rules help teams reconsider projects objectively?',
    ],
  },
  {
    text: 'Planning fallacy',
    questions: [
      'Why do people underestimate the time needed for future tasks?',
      'How does reference-class forecasting compare with personal estimates?',
      'Which project features make schedule estimates especially unreliable?',
    ],
  },
  {
    text: 'Pygmalion effect',
    questions: [
      'How can expectations influence another person’s performance?',
      'What evidence separates expectation effects from prior ability?',
      'How can teachers set high expectations without creating unequal treatment?',
    ],
  },
  {
    text: 'Affective forecasting',
    questions: [
      'How accurately do people predict their future emotional reactions?',
      'Which prediction errors appear in studies of choices and life events?',
      'How can forecasts inform decisions without being treated as certainty?',
    ],
  },
  {
    text: 'Peak-end rule',
    questions: [
      'How do the most intense moment and ending shape remembered experiences?',
      'What experiments compare remembered experience with moment-by-moment reports?',
      'When can this memory pattern matter in care or service design?',
    ],
  },
  {
    text: "Prisoner's dilemma",
    questions: [
      'Why can individually rational choices produce a worse joint outcome?',
      'How do repeated games change incentives to cooperate?',
      'Where do real institutions resemble this model, and where do they differ?',
    ],
  },
  {
    text: 'Schelling points',
    questions: [
      'How can people coordinate when they cannot communicate beforehand?',
      'What experiments test whether shared conventions guide focal choices?',
      'How do culture and context change which meeting point seems obvious?',
    ],
  },
  {
    text: 'Tit for tat',
    questions: [
      'How does this strategy respond to cooperation and defection over time?',
      'Under what tournament conditions has it performed well or poorly?',
      'How do noise and accidental defections affect its practical use?',
    ],
  },
  {
    text: 'Tragedy of the commons',
    questions: [
      'Why can shared resources be depleted by individually beneficial use?',
      'Which case studies compare community rules with centralized regulation?',
      'What governance conditions help users sustain a common resource?',
    ],
  },
  {
    text: 'Free-rider problem',
    questions: [
      'Why might someone benefit from a public good without contributing?',
      'How do researchers measure free-riding in experiments or field settings?',
      'Which incentives encourage contributions without excluding those in need?',
    ],
  },
  {
    text: 'Ultimatum game',
    questions: [
      'Why do some people reject offers that provide them with something?',
      'How do stake size and cultural setting change experimental results?',
      'What can this game reveal, and not reveal, about fairness in markets?',
    ],
  },
  {
    text: 'Nash equilibrium',
    questions: [
      'What makes a strategy profile stable against one-sided changes?',
      'How can a simple payoff matrix be used to find an equilibrium?',
      'Why might an equilibrium be inefficient or fail to predict real behavior?',
    ],
  },
  {
    text: 'War of attrition',
    questions: [
      'How do escalating costs shape decisions to persist or withdraw?',
      'What evidence distinguishes strategic delay from ordinary sunk costs?',
      'How does this model illuminate disputes, auctions, or animal contests?',
    ],
  },
  {
    text: "Volunteer's dilemma",
    questions: [
      'Why can a group depend on one person to take a costly action?',
      'How do group size and success probability affect who volunteers?',
      'What real emergencies fit this model, and where does it fall short?',
    ],
  },
  {
    text: 'Coordination problem',
    questions: [
      'Why can people prefer different outcomes even when coordination helps?',
      'How do standards or conventions solve coordination in networked settings?',
      'What happens when groups coordinate on an inefficient convention?',
    ],
  },
  {
    text: 'Bystander effect',
    questions: [
      'How can the presence of others affect helping in an emergency?',
      'What do field studies show beyond classic laboratory experiments?',
      'How do danger, responsibility, and clear requests change intervention?',
    ],
  },
  {
    text: 'Ringelmann effect',
    questions: [
      'Why can individual effort decline as a group grows?',
      'How do studies separate coordination losses from reduced motivation?',
      'Which task designs help teams preserve visible individual contributions?',
    ],
  },
  {
    text: 'Groupthink',
    questions: [
      'How can pressure for agreement narrow a group’s consideration of options?',
      'What evidence supports the concept beyond retrospective case studies?',
      'Which meeting practices invite dissent without slowing every decision?',
    ],
  },
  {
    text: 'Information cascades',
    questions: [
      'How can people’s observed choices outweigh their private information?',
      'What experiments show when cascades form or break?',
      'How can cascades spread through markets or online recommendations?',
    ],
  },
  {
    text: 'Principal-agent problem',
    questions: [
      'How do conflicting goals and hidden actions complicate delegation?',
      'What evidence reveals incentive problems in organizations?',
      'How can monitoring improve accountability while preserving autonomy?',
    ],
  },
  {
    text: 'Signalling theory',
    questions: [
      'How can a costly signal communicate information that is hard to observe?',
      'What evidence tests whether a signal is credible in a specific setting?',
      'When do credentials or displays stop distinguishing people effectively?',
    ],
  },
  {
    text: 'Reciprocal altruism',
    questions: [
      'How can helping now benefit an individual through future cooperation?',
      'Which observations distinguish reciprocity from kin selection or mutual gain?',
      'What conditions make reciprocal help difficult to sustain?',
    ],
  },
  {
    text: 'Collective action problem',
    questions: [
      'Why can a group struggle to pursue a goal that benefits everyone?',
      'How do selective incentives change participation in collective efforts?',
      'Which organizing strategies overcome coordination and free-riding barriers?',
    ],
  },
  {
    text: 'Zero-sum games',
    questions: [
      'When does one player’s gain necessarily match another player’s loss?',
      'How can payoff structures show whether a conflict is truly zero-sum?',
      'Why can zero-sum assumptions hinder negotiation over shared gains?',
    ],
  },
  {
    text: 'Mechanism design',
    questions: [
      'How can rules be designed to produce desired outcomes from self-interested choices?',
      'What evidence helps evaluate an auction or matching mechanism?',
      'Which assumptions about information limit a proposed design?',
    ],
  },
  {
    text: "Simpson's paradox",
    questions: [
      'Why can a trend reverse when separate datasets are combined?',
      'Can you identify a real dataset where this reversal occurs?',
      'How can subgroup structure lead to misleading decisions?',
    ],
  },
  {
    text: "Berkson's paradox",
    questions: [
      'How can selecting people from a shared setting create a false association?',
      'What data show selection bias among hospitalized or referred patients?',
      'How should researchers account for selection when interpreting correlations?',
    ],
  },
  {
    text: "Prosecutor's fallacy",
    questions: [
      'Why is the probability of evidence given innocence not guilt probability?',
      'How can Bayes’ theorem clarify a forensic-statistics example?',
      'What information must decision-makers consider alongside a test result?',
    ],
  },
  {
    text: 'Survivorship bias',
    questions: [
      'How does studying only visible successes hide failed cases?',
      'What historical dataset changes when missing failures are included?',
      'How can this bias distort investment, hiring, or product decisions?',
    ],
  },
  {
    text: 'Regression to the mean',
    questions: [
      'Why do unusually high or low results often move closer to average?',
      'How can repeated measurements distinguish regression from a treatment effect?',
      'Why should evaluations avoid crediting ordinary fluctuation to an intervention?',
    ],
  },
  {
    text: 'Base rate fallacy',
    questions: [
      'Why can a vivid test result overwhelm the prevalence of a condition?',
      'How do base rates change the meaning of a positive screening result?',
      'Which visual formats help people combine prevalence and test accuracy?',
    ],
  },
  {
    text: 'Selection bias',
    questions: [
      'How can inclusion rules make a sample differ from its target population?',
      'Which recruitment patterns threaten a study’s conclusions?',
      'What design or weighting choices can reduce selection bias?',
    ],
  },
  {
    text: 'Birthday paradox',
    questions: [
      'Why do shared birthdays become likely in surprisingly small groups?',
      'How does the number of possible pairs drive the probability?',
      'Where do collision probabilities matter in computing or data security?',
    ],
  },
  {
    text: 'Monty Hall problem',
    questions: [
      'Why can switching doors improve the chance of winning?',
      'How does the host’s informed choice affect the conditional probabilities?',
      'What assumptions about the host would change the result?',
    ],
  },
  {
    text: 'Law of large numbers',
    questions: [
      'How does averaging many independent observations affect sample outcomes?',
      'What simulations illustrate convergence without implying a fixed short-run result?',
      'How is this law used in insurance or quality control?',
    ],
  },
  {
    text: 'Central limit theorem',
    questions: [
      'Why can sample means approach a normal distribution under varied conditions?',
      'How do sample size and skew affect the approximation in simulations?',
      'When is a normal approximation unsafe for real data?',
    ],
  },
  {
    text: 'Inspection paradox',
    questions: [
      'Why can a randomly arriving passenger wait longer than half an interval?',
      'How does interval length bias the time gaps people observe?',
      'Where does this effect matter in transit or service scheduling?',
    ],
  },
  {
    text: "Goodhart's law",
    questions: [
      'How can a useful measure become less informative when made a target?',
      'What case studies show incentives changing the measured behavior?',
      'How can organizations monitor goals without encouraging metric gaming?',
    ],
  },
  {
    text: 'P-hacking',
    questions: [
      'How can repeated analytical choices inflate false-positive findings?',
      'Which methods reveal selective analyses in published research?',
      'How do preregistration and transparent reporting address the problem?',
    ],
  },
  {
    text: 'Publication bias',
    questions: [
      'Why might positive or striking results be published more often?',
      'How do funnel plots and registries help detect missing studies?',
      'How can unpublished results change a meta-analysis conclusion?',
    ],
  },
  {
    text: 'Replication crisis',
    questions: [
      'Why have some published findings failed to replicate consistently?',
      'How do replication studies differ in power and method?',
      'Which reforms improve confidence without treating every failure as disproof?',
    ],
  },
  {
    text: 'Confounding variables',
    questions: [
      'How can a third factor create or distort an observed association?',
      'What design choices help identify confounding before analysis?',
      'Why can adjustment for the wrong variable introduce new bias?',
    ],
  },
  {
    text: 'Bayesian reasoning',
    questions: [
      'How does new evidence update a prior probability?',
      'Can you compare a Bayesian update with a real diagnostic example?',
      'How sensitive are conclusions to the selected prior and likelihood?',
    ],
  },
  {
    text: 'Ecological fallacy',
    questions: [
      'Why can group-level patterns fail to describe individual behavior?',
      'What data reveal a mistaken inference from regions to residents?',
      'How can multilevel analysis keep individual and group claims distinct?',
    ],
  },
  {
    text: 'Multiple comparisons problem',
    questions: [
      'Why do many simultaneous tests raise the chance of false positives?',
      'How do correction methods trade discovery power against error control?',
      'When should researchers adjust thresholds or validate results independently?',
    ],
  },
  {
    text: 'Opportunity cost',
    questions: [
      'How does the value of the best forgone option shape a decision?',
      'Can you estimate the opportunity cost of a real education or work choice?',
      'Why do people overlook non-cash costs when comparing alternatives?',
    ],
  },
  {
    text: 'Comparative advantage',
    questions: [
      'How can specialization benefit parties with different relative costs?',
      'What data would reveal comparative advantage between two producers?',
      'How do adjustment costs affect gains from trade in the short term?',
    ],
  },
  {
    text: 'Lindy effect',
    questions: [
      'Why might a nonperishable idea’s past survival inform its future longevity?',
      'What evidence supports or challenges the effect across fields?',
      'When is survival time a poor guide to a technology’s remaining life?',
    ],
  },
  {
    text: 'Network effects',
    questions: [
      'How can a product become more useful as more people use it?',
      'Which market examples distinguish direct from indirect network effects?',
      'How can network effects create lock-in or barriers for new entrants?',
    ],
  },
  {
    text: 'Economies of scale',
    questions: [
      'How can average production costs fall as output increases?',
      'What company data distinguish scale economies from temporary discounts?',
      'At what point can coordination costs offset the benefits of size?',
    ],
  },
  {
    text: 'Law of diminishing returns',
    questions: [
      'Why can each added input produce a smaller increase in output?',
      'How could production data reveal diminishing marginal returns?',
      'What assumptions make this law useful for a business decision?',
    ],
  },
  {
    text: "Winner's curse",
    questions: [
      'Why might the winning bidder have overestimated an item’s common value?',
      'How do auction studies measure the winner’s curse?',
      'Which bidding strategies reduce overpayment when value is uncertain?',
    ],
  },
  {
    text: 'Creative destruction',
    questions: [
      'How can innovation replace existing firms, jobs, or technologies?',
      'Which historical cases show both productivity gains and displaced workers?',
      'What policies help communities adapt without blocking useful innovation?',
    ],
  },
  {
    text: 'Transaction costs',
    questions: [
      'Which search, bargaining, and enforcement costs shape an exchange?',
      'How can digital platforms change transaction costs in a market?',
      'When do lower transaction costs create new risks or intermediaries?',
    ],
  },
  {
    text: 'Price discrimination',
    questions: [
      'How do sellers charge different prices for similar products?',
      'What evidence shows which customer groups face different effective prices?',
      'When can price discrimination expand access or raise fairness concerns?',
    ],
  },
  {
    text: 'Cobra effect',
    questions: [
      'How can an incentive designed to solve a problem worsen it?',
      'What historical evidence distinguishes the story from later retellings?',
      'How can policy pilots detect perverse incentives before scaling?',
    ],
  },
  {
    text: 'Paradox of thrift',
    questions: [
      'How can widespread saving reduce total spending during a downturn?',
      'What economic data test this effect across recessions?',
      'How do interest rates and government spending alter the outcome?',
    ],
  },
  {
    text: 'Resource curse',
    questions: [
      'Why do some resource-rich economies experience weak broader development?',
      'How do researchers compare institutions and growth across resource exporters?',
      'Which policies help convert resource revenue into lasting public benefits?',
    ],
  },
  {
    text: 'Moral hazard',
    questions: [
      'How can protection from risk change someone’s incentives to take it?',
      'What evidence separates moral hazard from people selecting into coverage?',
      'How can insurance design balance risk sharing and responsible behavior?',
    ],
  },
  {
    text: 'Adverse selection',
    questions: [
      'How can hidden information attract higher-risk participants to a market?',
      'What data reveal selection effects in insurance or lending?',
      'Which disclosure or screening rules improve markets without excluding groups?',
    ],
  },
  {
    text: 'Middle-income trap',
    questions: [
      'Why can some economies struggle to sustain growth after industrialization?',
      'How do researchers define and test a middle-income trap?',
      'Which education, productivity, or institutional changes support upgrading?',
    ],
  },
  {
    text: 'Gig economy',
    questions: [
      'How do platform-mediated jobs differ from standard employment?',
      'What evidence compares worker earnings, autonomy, and job security?',
      'How might labor rules protect workers while retaining useful flexibility?',
    ],
  },
  {
    text: 'Bullwhip effect',
    questions: [
      'Why can small changes in customer demand create larger supply swings?',
      'How do inventory and order data reveal amplification along a supply chain?',
      'Which information-sharing practices reduce volatility without excess stock?',
    ],
  },
  {
    text: "Innovator's dilemma",
    questions: [
      'Why can successful firms overlook technologies that begin in small markets?',
      'Which case studies support or challenge this account of disruption?',
      'How can established firms explore new markets without abandoning current users?',
    ],
  },
  {
    text: 'Experience curve',
    questions: [
      'How can cumulative production reduce unit costs through learning?',
      'What company data separate learning effects from scale economies?',
      'When might accumulated experience fail to predict future cost reductions?',
    ],
  },
  {
    text: 'Credential inflation',
    questions: [
      'How can employers raise education requirements without changing job tasks?',
      'What labor-market evidence tracks credential requirements over time?',
      'How does credential inflation affect access for capable applicants?',
    ],
  },
  {
    text: 'Human capital',
    questions: [
      'How do education, skills, and health contribute to productive capacity?',
      'What evidence estimates returns to training beyond worker selection?',
      'How can human-capital measures miss unpaid work or unequal opportunity?',
    ],
  },
  {
    text: 'Peter principle',
    questions: [
      'How can promotion into a new role exceed an employee’s current strengths?',
      'What organizational data could test this principle rather than repeat the joke?',
      'How might role-specific assessment improve promotion decisions?',
    ],
  },
  {
    text: "Parkinson's law",
    questions: [
      'What does the claim about work expanding to fill time predict?',
      'Which workplace observations support or challenge the claim?',
      'How can deadlines help focus work without encouraging rushed output?',
    ],
  },
  {
    text: 'Learning curve',
    questions: [
      'How does performance change with repeated practice or production?',
      'What data distinguish individual learning from team or process improvements?',
      'When does a learning curve flatten or fail to transfer to new tasks?',
    ],
  },
  {
    text: 'Spacing effect',
    questions: [
      'Why can spreading study sessions improve later recall?',
      'How do experiments compare different gaps between study sessions?',
      'How should spacing change with material difficulty and exam timing?',
    ],
  },
  {
    text: 'Testing effect',
    questions: [
      'Why can retrieving information strengthen later memory more than rereading?',
      'What study designs compare retrieval practice with equivalent restudy?',
      'How can low-stakes quizzes support learning without increasing test anxiety?',
    ],
  },
  {
    text: 'Deliberate practice',
    questions: [
      'What distinguishes focused practice with feedback from simple repetition?',
      'How strong is the evidence linking deliberate practice to expertise?',
      'Which factors beyond practice help explain differences in performance?',
    ],
  },
  {
    text: 'Forgetting curve',
    questions: [
      'How does recall change as time passes without review?',
      'How do modern studies measure forgetting across different kinds of material?',
      'How can spaced review respond to individual differences in retention?',
    ],
  },
  {
    text: 'Interleaved learning',
    questions: [
      'How does mixing problem types affect learning compared with blocked practice?',
      'Which subjects show reliable benefits or limits of interleaving?',
      'When might beginners need more focused practice before mixing topics?',
    ],
  },
  {
    text: 'Cognitive load theory',
    questions: [
      'How does working-memory capacity shape the design of instruction?',
      'What evidence distinguishes intrinsic, extraneous, and germane load?',
      'How can a lesson reduce unnecessary load without oversimplifying content?',
    ],
  },
  {
    text: 'Skills gap',
    questions: [
      'How do employers and educators define a gap between skills and jobs?',
      'What data separate a genuine shortage from weak recruitment or pay?',
      'Which training partnerships help learners gain skills that employers use?',
    ],
  },
  {
    text: 'Hidden curriculum',
    questions: [
      'What unwritten norms do students learn alongside formal lessons?',
      'How do researchers observe these norms across schools or social groups?',
      'How can hidden expectations reproduce inequality or support belonging?',
    ],
  },
  {
    text: 'Technological unemployment',
    questions: [
      'How can automation displace some tasks while creating others?',
      'What labor data distinguish technology effects from broader economic shifts?',
      'Which policies help workers move into changing occupations?',
    ],
  },
  {
    text: 'Productivity paradox',
    questions: [
      'Why might major technology investment not appear in measured productivity?',
      'How do measurement delays and organizational change explain the gap?',
      'Which indicators capture digital benefits that GDP statistics may miss?',
    ],
  },
  {
    text: 'Matthew effect in education',
    questions: [
      'How can early learning advantages compound over a student’s education?',
      'What longitudinal evidence tracks widening or narrowing achievement gaps?',
      'Which interventions help without labeling students by early performance?',
    ],
  },
  {
    text: 'Apprenticeship model',
    questions: [
      'How does learning alongside experienced workers develop practical skills?',
      'What evidence compares apprenticeship outcomes with classroom-only pathways?',
      'How can programs ensure training quality and portable credentials?',
    ],
  },
  {
    text: 'Knowledge transfer',
    questions: [
      'What helps knowledge move between people, teams, or organizations?',
      'How can case studies measure whether transferred practices actually work?',
      'Why might context-specific expertise fail when copied elsewhere?',
    ],
  },
  {
    text: 'Psychological safety',
    questions: [
      'How does feeling safe to speak up affect team learning?',
      'What measures distinguish psychological safety from comfort or agreement?',
      'How can leaders invite dissent while maintaining accountability?',
    ],
  },
  {
    text: 'Glass ceiling',
    questions: [
      'What barriers can limit advancement despite similar qualifications?',
      'How do promotion and pay data test for unequal progression?',
      'Which organizational changes address barriers without relying on one metric?',
    ],
  },
  {
    text: 'Algorithmic bias',
    questions: [
      'How can data, labels, or model choices produce unequal outcomes?',
      'Which fairness metrics reveal different kinds of disparate impact?',
      'What trade-offs arise when auditing or correcting a deployed system?',
    ],
  },
  {
    text: 'Filter bubbles',
    questions: [
      'How might personalization narrow the information a user encounters?',
      'What studies measure exposure diversity on recommendation platforms?',
      'How much do user choices matter compared with ranking algorithms?',
    ],
  },
  {
    text: 'Echo chambers',
    questions: [
      'How do social networks reinforce shared beliefs or exclude disagreement?',
      'What evidence distinguishes echo chambers from ordinary homophily?',
      'Which platform or community changes broaden discussion without forced exposure?',
    ],
  },
  {
    text: 'Attention economy',
    questions: [
      'How do digital services compete for limited user attention?',
      'What measures reveal the effects of engagement-based business models?',
      'Which design choices support user goals instead of maximizing time spent?',
    ],
  },
  {
    text: 'AI alignment problem',
    questions: [
      'What makes it difficult to ensure an AI system follows intended goals?',
      'How do evaluations test behavior under unfamiliar or adversarial conditions?',
      'Which alignment risks remain difficult to measure before deployment?',
    ],
  },
  {
    text: 'Black box problem',
    questions: [
      'Why can complex models be difficult to interpret or audit?',
      'How do explanation methods compare with simpler, transparent models?',
      'When can explanations create false confidence about a system’s decisions?',
    ],
  },
  {
    text: 'AI hallucinations',
    questions: [
      'Why can a language model generate plausible but unsupported statements?',
      'How do benchmarks measure factual errors across different tasks?',
      'Which retrieval or review methods reduce risk without guaranteeing correctness?',
    ],
  },
  {
    text: 'Cold start problem',
    questions: [
      'Why do recommendation systems struggle with new users or items?',
      'How do platforms evaluate recommendations before much interaction data exists?',
      'What onboarding choices help without collecting unnecessary personal information?',
    ],
  },
  {
    text: 'Digital divide',
    questions: [
      'How do access, skills, and quality of connection shape digital participation?',
      'Which surveys reveal gaps hidden by simple device-ownership measures?',
      'What policies improve meaningful access in underserved communities?',
    ],
  },
  {
    text: 'Platform lock-in',
    questions: [
      'How can switching costs keep users or businesses on one platform?',
      'What evidence distinguishes lock-in from genuine product preference?',
      'How might interoperability help, and what security trade-offs could follow?',
    ],
  },
  {
    text: 'Privacy paradox',
    questions: [
      'Why might stated privacy concerns differ from observed disclosure choices?',
      'How do experiments account for defaults, trust, and immediate rewards?',
      'What does this gap imply for consent design and privacy policy?',
    ],
  },
  {
    text: 'Streisand effect',
    questions: [
      'How can attempts to suppress information draw wider public attention to it?',
      'Which documented cases show the effect and its limits?',
      'How should organizations weigh legal remedies against amplification risk?',
    ],
  },
  {
    text: 'Dead internet theory',
    questions: [
      'What claims does this theory make about bots and online activity?',
      'What platform data support or challenge those claims?',
      'How can researchers estimate automation without treating it as proof of a conspiracy?',
    ],
  },
  {
    text: 'Model collapse',
    questions: [
      'How can repeated training on generated data affect future model outputs?',
      'Which experiments identify degradation and distinguish it from other causes?',
      'What data-provenance practices could limit this risk?',
    ],
  },
  {
    text: 'Automation paradox',
    questions: [
      'How can automation reduce routine work while increasing human oversight demands?',
      'What evidence tracks operator workload before and after automation?',
      'How should systems preserve human skill and intervention readiness?',
    ],
  },
  {
    text: 'Long tail of the internet',
    questions: [
      'How can online distribution make niche products easier to find?',
      'What sales data test whether many rare items add substantial demand?',
      'How do discovery costs limit the long-tail effect for consumers?',
    ],
  },
  {
    text: 'Technological singularity',
    questions: [
      'What scenarios do people mean when they predict a technological singularity?',
      'Which assumptions drive forecasts of accelerating machine capability?',
      'How can speculative timelines be evaluated without presenting them as facts?',
    ],
  },
  {
    text: 'Open-source ecosystem',
    questions: [
      'How do contributors, maintainers, users, and funders sustain shared software?',
      'What evidence links governance or funding to project health?',
      'How can organizations manage security and maintenance in open-source dependencies?',
    ],
  },
  {
    text: 'Federated learning',
    questions: [
      'How can models be trained across devices without centralizing raw data?',
      'What experiments measure privacy, communication, and accuracy trade-offs?',
      'Which attacks can still reveal information from shared model updates?',
    ],
  },
  {
    text: 'Right to be forgotten',
    questions: [
      'How do deletion rights balance privacy against public-interest access?',
      'How have courts or regulators applied these rights in practice?',
      'What challenges arise when removal requests cross national jurisdictions?',
    ],
  },
  {
    text: 'Population aging',
    questions: [
      'How do longer lives and age structure change a population over time?',
      'Which projections show effects on health services and labor supply?',
      'How can cities support older adults without treating them as a uniform group?',
    ],
  },
  {
    text: 'Declining fertility rates',
    questions: [
      'Which economic and social factors are associated with lower birth rates?',
      'How do fertility measures differ from completed family size?',
      'What policy evidence exists, and how should personal choice be protected?',
    ],
  },
  {
    text: 'Urbanization',
    questions: [
      'Why do people and jobs concentrate in growing urban areas?',
      'How do census data distinguish migration from natural population growth?',
      'Which planning choices affect housing, transport, and access to services?',
    ],
  },
  {
    text: 'Housing affordability',
    questions: [
      'How do income, rent, prices, and supply shape housing affordability?',
      'Which measures best compare burdens across cities and household types?',
      'What evidence evaluates zoning, construction, or rental assistance policies?',
    ],
  },
  {
    text: 'Demographic dividend',
    questions: [
      'How can a larger working-age share create an opportunity for growth?',
      'What data show whether jobs and education convert that opportunity into gains?',
      'Why is the dividend not automatic for every country?',
    ],
  },
  {
    text: 'Social mobility',
    questions: [
      'How do researchers measure movement across income or status generations?',
      'What regional data reveal differences in opportunity?',
      'Which policies are linked to mobility, and how strong is the evidence?',
    ],
  },
  {
    text: 'Loneliness epidemic',
    questions: [
      'How do surveys distinguish loneliness from living alone or social isolation?',
      'What evidence supports claims of a population-wide increase?',
      'Which interventions help different groups, and how are outcomes measured?',
    ],
  },
  {
    text: 'Digital public sphere',
    questions: [
      'How do online platforms shape public debate and civic participation?',
      'What evidence links platform design to who is heard or excluded?',
      'How can moderation protect participation while respecting expression?',
    ],
  },
  {
    text: 'Social capital',
    questions: [
      'How do networks and trust help people coordinate or access support?',
      'Which measures distinguish bonding ties from bridging ties?',
      'When can strong networks exclude outsiders or reinforce unequal access?',
    ],
  },
  {
    text: 'Broken windows theory',
    questions: [
      'What does the theory predict about visible disorder and further crime?',
      'How do controlled studies compare it with neighborhood-level evidence?',
      'What risks arise when enforcement targets signs of disorder?',
    ],
  },
  {
    text: 'Tragedy of the anticommons',
    questions: [
      'How can fragmented ownership make shared resources difficult to use?',
      'What cases show overlapping rights blocking innovation or access?',
      'Which licensing or coordination rules can reduce holdout problems?',
    ],
  },
  {
    text: 'Institutional trust',
    questions: [
      'How do people form trust in public institutions and their decisions?',
      'What surveys distinguish trust from satisfaction or political support?',
      'Which transparent practices are associated with trust over time?',
    ],
  },
  {
    text: 'Cultural evolution',
    questions: [
      'How do ideas and practices spread or change across generations?',
      'What evidence distinguishes social learning from genetic inheritance?',
      'How can cultural change be studied without treating groups as static?',
    ],
  },
  {
    text: 'Paradox of tolerance',
    questions: [
      'How does this argument frame limits on tolerating intolerant movements?',
      'What historical examples are used to support or challenge the argument?',
      'How can democratic institutions define limits without suppressing dissent?',
    ],
  },
  {
    text: 'Gentrification',
    questions: [
      'How do investment and rising costs change a neighborhood over time?',
      'What data distinguish displacement from broader population turnover?',
      'Which housing policies protect residents while allowing local investment?',
    ],
  },
  {
    text: 'Collective memory',
    questions: [
      'How do groups construct and transmit shared accounts of the past?',
      'What sources reveal differences between public memory and historical records?',
      'How can commemorations shape identity or political conflict?',
    ],
  },
  {
    text: 'Wealth gap',
    questions: [
      'How do assets and debts differ across households and generations?',
      'Which datasets best capture wealth held in housing or private businesses?',
      'How do inheritance, taxation, and returns affect wealth concentration?',
    ],
  },
  {
    text: 'Informal economy',
    questions: [
      'What kinds of work and exchange fall outside formal regulation or records?',
      'How do surveys estimate activity that official accounts may miss?',
      'What protections can improve workers’ security without eliminating livelihoods?',
    ],
  },
  {
    text: 'Brain drain',
    questions: [
      'How can skilled migration affect origin and destination communities?',
      'What evidence separates permanent loss from remittances or return migration?',
      'Which policies help countries retain skills or benefit from diaspora networks?',
    ],
  },
  {
    text: 'Demographic transition',
    questions: [
      'How do birth and death rates change as societies develop?',
      'How well does the model describe countries with different histories?',
      'What does the transition imply for schools, workforces, and care systems?',
    ],
  },
  {
    text: 'Placebo effect',
    questions: [
      'How can expectations and treatment context influence reported outcomes?',
      'How do blinded trials separate placebo responses from natural change?',
      'What ethical limits apply when using placebo controls in clinical research?',
    ],
  },
  {
    text: 'Nocebo effect',
    questions: [
      'How can negative expectations contribute to reported symptoms?',
      'What trial evidence distinguishes nocebo responses from adverse drug effects?',
      'How can clinicians explain risks accurately without amplifying fear?',
    ],
  },
  {
    text: 'Herd immunity',
    questions: [
      'How does population immunity reduce transmission to people still susceptible?',
      'What factors change the vaccination level needed for indirect protection?',
      'Why does the threshold vary by disease and social contact patterns?',
    ],
  },
  {
    text: 'Circadian rhythms',
    questions: [
      'How do internal clocks coordinate sleep, hormones, and daily behavior?',
      'What evidence measures circadian phase independently of schedules?',
      'How can shift work or light exposure disrupt these rhythms?',
    ],
  },
  {
    text: 'Neuroplasticity',
    questions: [
      'How can experience or injury change connections and function in the brain?',
      'Which imaging or behavioral measures support claims of neural change?',
      'What limits distinguish useful adaptation from unsupported brain-training claims?',
    ],
  },
  {
    text: 'Antibiotic resistance',
    questions: [
      'How do bacteria evolve resistance under antibiotic selection pressure?',
      'What surveillance data track resistant infections across communities?',
      'Which stewardship and infection-control measures slow resistance?',
    ],
  },
  {
    text: 'Gut-brain axis',
    questions: [
      'What pathways may connect gut microbes, the nervous system, and behavior?',
      'Which human studies support causation rather than correlation?',
      'What evidence is needed before microbiome treatments guide mental-health care?',
    ],
  },
  {
    text: 'Hygiene hypothesis',
    questions: [
      'How did early exposure hypotheses develop into modern immune theories?',
      'What evidence supports or challenges links between microbes and allergies?',
      'Why should this hypothesis not be interpreted as advice to avoid hygiene?',
    ],
  },
  {
    text: 'Epigenetics',
    questions: [
      'How can gene activity change without altering the DNA sequence?',
      'Which studies distinguish stable epigenetic marks from temporary responses?',
      'What evidence is required before claiming an effect passes between generations?',
    ],
  },
  {
    text: 'Cellular senescence',
    questions: [
      'Why do some cells stop dividing while remaining metabolically active?',
      'How do researchers identify senescent cells in living tissue?',
      'What benefits and harms might senescence have during aging or healing?',
    ],
  },
  {
    text: 'Microbiome',
    questions: [
      'How do microbial communities vary across body sites and individuals?',
      'What study designs help separate microbial causes from health correlations?',
      'How do diet, medication, and sampling methods affect microbiome findings?',
    ],
  },
  {
    text: 'Sleep and memory consolidation',
    questions: [
      'How does sleep contribute to stabilizing or reorganizing memories?',
      'What experiments compare memory after sleep with matched wake periods?',
      'Which memory types show different relationships with sleep stages?',
    ],
  },
  {
    text: 'Evolutionary mismatch hypothesis',
    questions: [
      'How can modern environments differ from conditions in which traits evolved?',
      'What evidence tests a mismatch explanation against other causes?',
      'When does this hypothesis generate useful predictions about health?',
    ],
  },
  {
    text: 'Immunological memory',
    questions: [
      'How do memory cells help the immune system respond to later exposure?',
      'What measurements compare immune memory after infection and vaccination?',
      'How do waning protection and pathogen change affect long-term immunity?',
    ],
  },
  {
    text: 'Autophagy',
    questions: [
      'How do cells break down and recycle damaged components?',
      'Which experiments measure autophagic activity rather than a single marker?',
      'What limits exist when translating cell studies into health claims?',
    ],
  },
  {
    text: 'Stress response',
    questions: [
      'How do hormonal and nervous systems respond to acute stress?',
      'What evidence distinguishes short-term adaptation from chronic harm?',
      'How do social conditions shape stress exposure and recovery?',
    ],
  },
  {
    text: 'Genetic bottleneck effect',
    questions: [
      'How can a sharp population decline reduce genetic variation?',
      'What genetic patterns help identify a past bottleneck?',
      'How might reduced diversity affect a population’s future resilience?',
    ],
  },
  {
    text: 'Founder effect',
    questions: [
      'Why can a new population have different allele frequencies from its source?',
      'What population-genetic evidence distinguishes founder effects from selection?',
      'How can founder events influence inherited disease prevalence?',
    ],
  },
  {
    text: 'Evolutionary arms race',
    questions: [
      'How can interacting species drive reciprocal adaptations over time?',
      'What field evidence reveals coevolution rather than coincidental change?',
      'How can resistance and counter-adaptation affect pest or disease control?',
    ],
  },
  {
    text: 'Trade-offs of biological aging',
    questions: [
      'How can traits that help early life carry costs later in life?',
      'What evidence supports competing evolutionary explanations of aging?',
      'How do trade-offs complicate attempts to extend healthy lifespan?',
    ],
  },
  {
    text: 'Microplastics',
    questions: [
      'How are microplastics produced, transported, and measured in ecosystems?',
      'What do current studies establish about exposure and health effects?',
      'Which sampling limits make comparisons across studies difficult?',
    ],
  },
  {
    text: 'Climate tipping points',
    questions: [
      'What makes a climate system capable of an abrupt or self-reinforcing shift?',
      'Which observations help estimate thresholds and uncertainty?',
      'How should decision-makers use tipping-point risks without overstating certainty?',
    ],
  },
  {
    text: 'Carbon budget',
    questions: [
      'How is a remaining carbon budget linked to a temperature target?',
      'How do emissions estimates and climate sensitivity change budget calculations?',
      'What equity questions arise when dividing a global budget among countries?',
    ],
  },
  {
    text: 'Jevons paradox',
    questions: [
      'How can efficiency improvements increase total use of a resource?',
      'What evidence separates rebound effects from other demand changes?',
      'When do efficiency gains still reduce total energy consumption?',
    ],
  },
  {
    text: 'Urban heat island effect',
    questions: [
      'How do buildings and paved surfaces make cities warmer than nearby areas?',
      'Which measurements compare neighborhood temperatures across day and night?',
      'How effective are trees, reflective roofs, and shade for reducing heat exposure?',
    ],
  },
  {
    text: 'Ocean acidification',
    questions: [
      'How does absorbed carbon dioxide change ocean chemistry?',
      'What measurements track changes in pH and carbonate availability?',
      'How do impacts vary among marine species and local ecosystems?',
    ],
  },
  {
    text: 'Carbon capture',
    questions: [
      'How do capture methods separate carbon dioxide from emissions or air?',
      'What lifecycle evidence compares captured carbon with avoided emissions?',
      'Which storage, cost, and energy limits affect deployment at scale?',
    ],
  },
  {
    text: 'Circular economy',
    questions: [
      'How do reuse, repair, and recycling aim to reduce material waste?',
      'What lifecycle studies show whether circular systems lower total impacts?',
      'Where can recycling or reuse shift burdens instead of eliminating them?',
    ],
  },
  {
    text: 'Carbon leakage',
    questions: [
      'How can emissions-intensive production move to regions with weaker rules?',
      'What trade and emissions data help estimate leakage?',
      'How might border measures reduce leakage while affecting trade equity?',
    ],
  },
  {
    text: 'Energy transition',
    questions: [
      'What changes are involved in shifting energy systems away from fossil fuels?',
      'How do grid, investment, and emissions data track transition progress?',
      'How can reliability and affordability be maintained during the transition?',
    ],
  },
  {
    text: 'Biodiversity loss',
    questions: [
      'How do habitat change, exploitation, and climate affect species diversity?',
      'Which indicators track biodiversity beyond total species counts?',
      'What conservation approaches show measurable recovery in real ecosystems?',
    ],
  },
  {
    text: 'Albedo effect',
    questions: [
      'How does surface reflectivity change the amount of solar energy absorbed?',
      'What observations show albedo shifts as ice or land cover changes?',
      'How can clouds and aerosols complicate estimates of this effect?',
    ],
  },
  {
    text: 'Desertification',
    questions: [
      'How can land degradation reduce the productivity of dryland ecosystems?',
      'Which indicators separate desertification from temporary drought?',
      'What restoration methods work under local climate and livelihood conditions?',
    ],
  },
  {
    text: 'Water scarcity',
    questions: [
      'How do physical shortages and unequal access contribute to water scarcity?',
      'What measures compare water stress across regions and seasons?',
      'Which conservation or allocation policies protect both people and ecosystems?',
    ],
  },
  {
    text: 'Nitrogen cycle',
    questions: [
      'How do microbes and ecosystems transform nitrogen between chemical forms?',
      'What measurements trace human changes to nitrogen flows?',
      'How can fertilizer use be balanced with water and air quality?',
    ],
  },
  {
    text: 'Ecological footprint',
    questions: [
      'How does this measure compare resource demand with biological capacity?',
      'What assumptions most affect a country’s footprint estimate?',
      'What environmental impacts does the metric leave outside its accounting?',
    ],
  },
  {
    text: 'Renewable energy intermittency',
    questions: [
      'How do weather and time affect wind and solar electricity output?',
      'What grid data show the value of storage and transmission?',
      'How can flexible demand support reliability as renewable shares rise?',
    ],
  },
  {
    text: 'Climate feedback loops',
    questions: [
      'How can an initial climate change trigger processes that amplify or dampen it?',
      'Which observations constrain the strength of major climate feedbacks?',
      'How do feedback uncertainties affect future warming estimates?',
    ],
  },
  {
    text: 'Green paradox',
    questions: [
      'How might anticipated climate policy affect the timing of fossil-fuel extraction?',
      'What economic models and evidence test this proposed response?',
      'Which policy designs could reduce any incentive to extract sooner?',
    ],
  },
  {
    text: 'Environmental externalities',
    questions: [
      'How can production impose costs on people outside a market transaction?',
      'What evidence helps estimate pollution costs for a specific activity?',
      'How do taxes, standards, and permits compare in addressing externalities?',
    ],
  },
  {
    text: 'Fermi paradox',
    questions: [
      'Why is the apparent lack of detected extraterrestrial life considered puzzling?',
      'Which assumptions in the argument are most uncertain?',
      'How could future observations distinguish among possible explanations?',
    ],
  },
  {
    text: 'Drake equation',
    questions: [
      'Which factors does the equation use to estimate communicating civilizations?',
      'How do uncertain terms affect the range of possible estimates?',
      'What observations could improve the least-known inputs?',
    ],
  },
  {
    text: 'Black hole event horizons',
    questions: [
      'What boundary defines the point beyond which light cannot escape a black hole?',
      'How do observations test predictions about black hole environments?',
      'Why can distant measurements not directly reveal the horizon’s interior?',
    ],
  },
  {
    text: 'Time dilation',
    questions: [
      'How do motion and gravity affect the rate at which clocks measure time?',
      'Which experiments verify relativistic timing differences?',
      'How must satellite navigation account for these effects?',
    ],
  },
  {
    text: 'Quantum entanglement',
    questions: [
      'What correlations make entangled particles different from classical systems?',
      'How do Bell tests rule out classes of local hidden-variable theories?',
      'What practical uses and communication limits apply to entanglement?',
    ],
  },
  {
    text: 'Dark matter',
    questions: [
      'What astronomical observations motivate the dark matter hypothesis?',
      'How do lensing and galaxy-motion measurements constrain its properties?',
      'Which candidate searches have yielded limits rather than detections?',
    ],
  },
  {
    text: 'Dark energy',
    questions: [
      'What observations indicate that cosmic expansion is accelerating?',
      'How do supernovae and baryon acoustic oscillations constrain expansion history?',
      'What alternatives to a cosmological constant remain under investigation?',
    ],
  },
  {
    text: 'Stellar nucleosynthesis',
    questions: [
      'How do stars produce elements through nuclear reactions?',
      'What evidence connects stellar spectra with predicted element abundances?',
      'Which heavy elements require explosive events beyond ordinary stellar fusion?',
    ],
  },
  {
    text: 'Exoplanet detection',
    questions: [
      'How do transit and radial-velocity methods reveal planets around other stars?',
      'What biases make some exoplanets easier to detect than others?',
      'How do follow-up observations improve estimates of a planet’s properties?',
    ],
  },
  {
    text: 'Cosmic microwave background',
    questions: [
      'What does this ancient radiation reveal about the early universe?',
      'How do temperature and polarization maps test cosmological models?',
      'Which foreground signals must be removed before interpreting the data?',
    ],
  },
  {
    text: 'Heat death of the universe',
    questions: [
      'What does a maximum-entropy future mean for available energy?',
      'How do expansion and dark energy assumptions affect this scenario?',
      'What uncertainties prevent a precise forecast of the universe’s far future?',
    ],
  },
  {
    text: 'Uncertainty principle',
    questions: [
      'Why can certain pairs of quantum properties not both have exact values?',
      'How do experiments distinguish intrinsic uncertainty from measurement error?',
      'What does the principle imply for quantum measurement and technology?',
    ],
  },
  {
    text: 'Cosmic inflation',
    questions: [
      'What early-universe expansion does inflation propose?',
      'Which observations are consistent with inflation, and what remains unconfirmed?',
      'How do competing inflation models make different testable predictions?',
    ],
  },
  {
    text: 'Gravitational waves',
    questions: [
      'How do accelerating massive objects produce ripples in spacetime?',
      'What signal patterns let detectors identify mergers of compact objects?',
      'How does gravitational-wave astronomy complement light-based observations?',
    ],
  },
  {
    text: 'Observer effect',
    questions: [
      'How can measurement interactions alter the system being observed?',
      'What laboratory evidence separates physical disturbance from observer bias?',
      'Why does this effect not imply that human consciousness controls outcomes?',
    ],
  },
  {
    text: 'Anthropic principle',
    questions: [
      'How does the principle connect observed conditions with the existence of observers?',
      'What selection effects matter when interpreting cosmological measurements?',
      'Which versions make testable claims, and which remain philosophical?',
    ],
  },
  {
    text: 'Many-worlds interpretation',
    questions: [
      'How does this interpretation explain quantum measurement without wavefunction collapse?',
      'What distinguishes its account conceptually from other interpretations?',
      'Can current experiments distinguish it from alternatives with the same predictions?',
    ],
  },
  {
    text: 'Arrow of time',
    questions: [
      'Why do everyday processes have a preferred direction in time?',
      'How does increasing entropy relate to the thermodynamic arrow?',
      'What open questions connect this arrow to cosmology and fundamental physics?',
    ],
  },
  {
    text: 'Chandrasekhar limit',
    questions: [
      'How does electron degeneracy pressure set a mass limit for white dwarfs?',
      'What observations support the predicted fate of massive white dwarfs?',
      'How does this limit help explain some Type Ia supernova models?',
    ],
  },
  {
    text: 'Cosmic distance ladder',
    questions: [
      'How do astronomers combine nearby and distant distance measurements?',
      'How do calibration uncertainties propagate between ladder rungs?',
      'What evidence informs current disagreements in the Hubble constant?',
    ],
  },
];

const topicsByTrack = {
  placement_hr: [
    'Tell me about yourself.',
    'What are your strengths and weaknesses?',
    'Why should we hire you?',
    'Describe a situation where you showed leadership.',
    'Tell me about a conflict you resolved in a team.',
    'What is your biggest achievement so far?',
    'Where do you see yourself in five years?',
    'Explain a challenge you overcame.',
    'What motivates you to work hard?',
    'How do you prioritize multiple deadlines?',
    'Describe your ideal work environment.',
    'Tell me about a time you made a mistake.',
    'How do you handle constructive feedback?',
    'Why are you interested in this role?',
    'What unique value will you bring to our team?',
  ],
  tech_60s: [
    'Explain REST APIs in 60 seconds.',
    'Explain the difference between SQL and NoSQL.',
    'What happens when you open a web page?',
    'Explain closures with a simple example.',
    'Describe the purpose of indexes in a database.',
    'Explain HTTP status codes 200, 404, and 500.',
    'What is the difference between authentication and authorization?',
    'Explain the event loop in JavaScript.',
    'What is an asynchronous function?',
    'Explain the difference between var, let, and const.',
    'What is a promise in JavaScript?',
    'Explain idempotency in API design.',
    'What is caching and why is it useful?',
    'Describe the difference between git merge and rebase.',
    'Explain how hashing differs from encryption.',
  ],
  abstract: [
    'What does success mean to you?',
    'If you could solve one global problem, what would it be?',
    'Is failure a better teacher than success?',
    'What makes a habit difficult to change?',
    'How does technology shape human relationships?',
    'What would you do with an extra hour every day?',
    'Does communication require agreement?',
    'What is the value of curiosity?',
    'How do people discover their strengths?',
    'What does meaningful work look like?',
    'Is confidence built or born?',
    'How should we measure personal growth?',
    'What is a better use of influence: power or trust?',
    'Why do first impressions matter?',
    'What does it mean to be a good listener?',
  ],
  research: researchTopics,
};

async function seedTopics() {
  const researchTopicTexts = researchTopics.map(({ text }) => text);
  const researchQuestions = researchTopics.flatMap(({ questions }) => questions);
  const hasValidResearchTopics = researchTopics.length === 200
    && new Set(researchTopicTexts).size === researchTopicTexts.length
    && researchTopics.every(({ questions }) => (
      questions.length === 3
      && questions.every((question) => question.trim().length > 0)
      && new Set(questions).size === questions.length
    ))
    && new Set(researchQuestions).size === researchQuestions.length;

  if (!hasValidResearchTopics) {
    throw new Error('Research topics must have 200 unique titles and three unique questions each.');
  }

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not set.');
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const operations = Object.entries(topicsByTrack).flatMap(
    ([track, topics]) =>
      topics.map((topic) => {
        const { text, questions } = typeof topic === 'string'
          ? { text: topic }
          : topic;
        return {
          updateOne: {
            filter: { text, track },
            update: {
              $set: {
                text,
                track,
                isActive: true,
                ...(questions ? { questions } : {}),
              },
            },
            upsert: true,
          },
        };
      }),
  );

  const result = await Topic.bulkWrite(operations);
  const retiredTopics = await Topic.updateMany(
    {
      track: 'research',
      isActive: true,
      text: { $nin: researchTopicTexts },
    },
    { $set: { isActive: false } },
  );
  console.log(
    `Topics seeded: ${result.upsertedCount} inserted, ${result.modifiedCount} updated, ${retiredTopics.modifiedCount} retired.`,
  );

  await mongoose.disconnect();
}

seedTopics().catch(async (error) => {
  console.error('Topic seed failed:', error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});

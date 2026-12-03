// Browser-local fallback engine used automatically when deployed statically
// (e.g., Netlify) without a connected FastAPI backend.

const STORAGE_KEY = 'skillai_static_demo_state_v1';

const LEVEL_LABELS = {
  0: 'No Knowledge',
  1: 'Beginner',
  2: 'Basic',
  3: 'Intermediate',
  4: 'Advanced',
  5: 'Expert',
};

const DEPARTMENTS = [
  { id: 1, code: 'NSSO', name: 'National Sample Survey Office (NSSO)', description: 'Conducts nationwide socio-economic, household, and enterprise sample surveys.' },
  { id: 2, code: 'NAD', name: 'National Accounts Division (NAD)', description: 'Compiles GDP, GVA, macroeconomic aggregates, and Input-Output tables.' },
  { id: 3, code: 'PSD', name: 'Price Statistics Division (PSD)', description: 'Compiles Consumer Price Index (CPI), inflation metrics, and price indices.' },
  { id: 4, code: 'SSD', name: 'Social Statistics Division (SSD)', description: 'Tracks SDG indicators, labour, health, education, and gender statistics.' },
  { id: 5, code: 'ESD', name: 'Economic Statistics Division (ESD)', description: 'Manages ASI, IIP, industrial, and agricultural statistical frameworks.' },
  { id: 6, code: 'DIID', name: 'Data Informatics & Innovation Division (DIID)', description: 'Leads microdata portals, AI/ML analytics, APIs, and statistical DPI.' },
  { id: 7, code: 'NSSTA', name: 'National Statistical Systems Training Academy (NSSTA)', description: 'Apex training academy for capacity building of statistical personnel.' },
];

const COMPETENCIES_SEED = [
  ['SURVEY_DESIGN', 'Survey Design', 'Statistical Competencies', 'Designing household and enterprise survey instruments, CAPI schedules, and pilot testing.', ['survey', 'questionnaire', 'capi', 'nsso', 'schedule', 'pilot'], false],
  ['SAMPLING_TECHNIQUES', 'Sampling Techniques', 'Statistical Competencies', 'Multi-stage stratified sampling, PPS selection, estimation weights, and variance calculation.', ['sampling', 'stratified', 'pps', 'weights', 'fsu', 'ssu', 'estimation'], false],
  ['NATIONAL_ACCOUNTS', 'National Accounts', 'Statistical Competencies', 'SNA 2008 concepts, GDP/GVA compilation, institutional sector accounts, and supply-use tables.', ['gdp', 'gva', 'sna', 'national accounts', 'macroeconomic', 'sut'], false],
  ['PRICE_STATISTICS', 'Price Statistics', 'Statistical Competencies', 'CPI/WPI index construction, Laspeyres/Jevons formulas, base revision, and hedonic adjustments.', ['cpi', 'wpi', 'price index', 'inflation', 'laspeyres', 'jevons'], false],
  ['LABOUR_STATISTICS', 'Labour Statistics', 'Statistical Competencies', 'PLFS concepts, LFPR, WPR, unemployment metrics, and informal sector labour measurement.', ['plfs', 'labour', 'employment', 'lfpr', 'wpr', 'workforce'], false],
  ['AGRICULTURAL_STATISTICS', 'Agricultural Statistics', 'Statistical Competencies', 'Crop estimation surveys, land-use classification, area & yield statistics, and horticulture.', ['agriculture', 'crop', 'yield', 'land use', 'rural'], false],
  ['INDUSTRIAL_STATISTICS', 'Industrial Statistics', 'Statistical Competencies', 'Annual Survey of Industries (ASI), Index of Industrial Production (IIP), and enterprise registers.', ['asi', 'iip', 'industrial', 'manufacturing', 'enterprise'], false],
  ['SDG_INDICATORS', 'SDG Indicators', 'Statistical Competencies', 'Sustainable Development Goals indicator frameworks, NIF monitoring, and disaggregated reporting.', ['sdg', 'sustainable development', 'nif', 'indicators', 'monitoring'], true],
  ['METADATA_STANDARDS', 'Metadata Standards', 'Statistical Competencies', 'SDMX, DDI metadata documentation, code lists, and statistical data exchange schemas.', ['metadata', 'sdmx', 'ddi', 'codebook', 'microdata documentation'], true],
  ['DATA_QUALITY_FRAMEWORKS', 'Data Quality Frameworks', 'Statistical Competencies', 'UN NQAF, GSBPM, data validation rules, imputation audits, and accuracy assurance.', ['nqaf', 'gsbpm', 'data quality', 'validation', 'imputation', 'audit'], false],
  ['PYTHON', 'Python', 'Technical Competencies', 'Python programming, Pandas, NumPy, unit-level microdata processing, and automated pipelines.', ['python', 'pandas', 'numpy', 'scripting', 'data processing'], false],
  ['R_PROGRAMMING', 'R Programming', 'Technical Competencies', 'Statistical computing in R, tidyverse, survey package estimation, and reproducible reporting.', ['r', 'r programming', 'rstudio', 'tidyverse', 'shiny'], false],
  ['SQL', 'SQL', 'Technical Competencies', 'Relational databases, PostgreSQL queries, joins, window functions, and analytical aggregations.', ['sql', 'postgresql', 'mysql', 'database', 'queries', 'cte'], false],
  ['STATA', 'Stata', 'Technical Competencies', 'Unit-level microdata tabulation, svyset survey weighting, and econometric analysis in Stata.', ['stata', 'svyset', 'do-file', 'tabulation'], false],
  ['SPSS', 'SPSS', 'Technical Competencies', 'Statistical analysis, cross-tabulation, and survey dataset cleaning using IBM SPSS.', ['spss', 'cross-tab', 'descriptive statistics'], false],
  ['SAS', 'SAS', 'Technical Competencies', 'Enterprise statistical programming, macro tabulation, and legacy survey validation in SAS.', ['sas', 'sas macro', 'enterprise analytics'], false],
  ['GIS', 'GIS', 'Technical Competencies', 'Geospatial mapping, QGIS/ArcGIS, spatial sampling frames, and thematic choropleth analytics.', ['gis', 'qgis', 'geospatial', 'spatial', 'mapping', 'shapefile'], true],
  ['DATA_VISUALIZATION', 'Data Visualization', 'Technical Competencies', 'Executive statistical dashboards, BI tools, accessible charts, and storytelling with data.', ['visualization', 'dashboard', 'power bi', 'tableau', 'charts', 'storytelling'], false],
  ['ARTIFICIAL_INTELLIGENCE', 'Artificial Intelligence', 'Technical Competencies', 'Applied AI, NLP for automated coding (NIC/NCO), LLM assistants, and intelligent automation.', ['artificial intelligence', 'ai', 'nlp', 'llm', 'genai', 'automation'], true],
  ['MACHINE_LEARNING', 'Machine Learning', 'Technical Competencies', 'Scikit-learn, predictive imputation, anomaly detection in surveys, and model evaluation.', ['machine learning', 'ml', 'scikit-learn', 'regression', 'classification', 'clustering'], true],
  ['CLOUD_COMPUTING', 'Cloud Computing', 'Technical Competencies', 'Scalable cloud data lakes, containerization, object storage, and distributed compute.', ['cloud', 'aws', 'azure', 'docker', 'kubernetes', 'data lake'], true],
  ['APIS', 'APIs', 'Technical Competencies', 'RESTful API design, FastAPI, OpenAPI schemas, and automated statistical data dissemination.', ['api', 'apis', 'rest', 'fastapi', 'json', 'openapi'], true],
  ['OPEN_DATA', 'Open Data', 'Technical Competencies', 'FAIR open data principles, machine-readable datasets, microdata portals, and licensing.', ['open data', 'fair', 'microdata portal', 'csv', 'parquet'], true],
  ['CYBERSECURITY', 'Cybersecurity', 'Digital Governance', 'Information security hygiene, RBAC, threat mitigation, and CERT-In compliance practices.', ['cybersecurity', 'security', 'cert-in', 'infosec', 'rbac'], false],
  ['DATA_PRIVACY', 'Data Privacy', 'Digital Governance', 'DPDP Act compliance, Statistical Disclosure Control (SDC), anonymization, and PII protection.', ['privacy', 'dpdp', 'anonymization', 'disclosure control', 'pii', 'confidentiality'], true],
  ['DIGITAL_SIGNATURES', 'Digital Signatures', 'Digital Governance', 'eSign, PKI workflows, verifiable official releases, and digital document authentication.', ['digital signature', 'esign', 'pki', 'e-office'], false],
  ['GOVERNMENT_CLOUD', 'Government Cloud', 'Digital Governance', 'MeghRaj GI Cloud architecture, NIC hosting norms, and sovereign data residency.', ['meghraj', 'government cloud', 'nic', 'gi cloud', 'sovereign'], true],
  ['DIGITAL_PUBLIC_INFRASTRUCTURE', 'Digital Public Infrastructure', 'Digital Governance', 'DPI building blocks, interoperable registries, consent layers, and national statistical exchanges.', ['dpi', 'digital public infrastructure', 'interoperability', 'india stack'], true],
  ['LEADERSHIP', 'Leadership', 'Behavioural and Managerial', 'Leading field and analytical teams, mentoring junior officers, and institutional vision.', ['leadership', 'team lead', 'mentoring', 'supervision'], false],
  ['COMMUNICATION', 'Communication', 'Behavioural and Managerial', 'Clear policy briefs, statistical press releases, stakeholder coordination, and presentations.', ['communication', 'briefing', 'presentation', 'writing', 'stakeholder'], false],
  ['PROJECT_MANAGEMENT', 'Project Management', 'Behavioural and Managerial', 'Planning survey cycles, milestone tracking, vendor coordination, and resource allocation.', ['project management', 'planning', 'timeline', 'agile', 'monitoring'], false],
  ['ETHICS', 'Ethics', 'Behavioural and Managerial', 'UN Fundamental Principles of Official Statistics, impartiality, integrity, and transparency.', ['ethics', 'impartiality', 'integrity', 'fundamental principles'], false],
  ['DECISION_MAKING', 'Decision Making', 'Behavioural and Managerial', 'Evidence-based administrative judgement, risk trade-offs, and timely escalation.', ['decision making', 'analytical judgement', 'problem solving'], false],
  ['CHANGE_MANAGEMENT', 'Change Management', 'Behavioural and Managerial', 'Driving digital modernization (CAPI, AI workflows) and cultural adoption in government offices.', ['change management', 'digital transformation', 'adoption', 'modernization'], false],
].map((c, idx) => ({
  id: idx + 1,
  code: c[0],
  name: c[1],
  category: c[2],
  description: c[3],
  keywords: c[4],
  is_emerging: c[5],
}));

const ROLES_SEED = [
  {
    id: 1,
    code: 'STAT_OFFICER',
    title: 'Statistical Officer',
    grade: 'Group B Gazetted',
    description: 'Core analytical and survey execution officer responsible for data processing, validation, and statistical reporting.',
    reqs: {
      SURVEY_DESIGN: [4, 1.5], SAMPLING_TECHNIQUES: [4, 1.5], DATA_QUALITY_FRAMEWORKS: [3, 1.3],
      SDG_INDICATORS: [3, 1.1], METADATA_STANDARDS: [3, 1.1], PRICE_STATISTICS: [3, 1.0],
      PYTHON: [4, 1.6], SQL: [3, 1.5], R_PROGRAMMING: [3, 1.1], STATA: [3, 1.0],
      DATA_VISUALIZATION: [3, 1.3], MACHINE_LEARNING: [3, 1.4], DATA_PRIVACY: [3, 1.3],
      DIGITAL_PUBLIC_INFRASTRUCTURE: [2, 1.0], CYBERSECURITY: [2, 1.0], COMMUNICATION: [3, 1.2],
      PROJECT_MANAGEMENT: [3, 1.1], ETHICS: [4, 1.4],
    },
  },
  {
    id: 2,
    code: 'SR_STAT_OFFICER',
    title: 'Senior Statistical Officer',
    grade: 'Group B / Senior Analyst',
    description: 'Leads regional/divisional statistical teams, validates complex aggregates, and supervises survey methodology.',
    reqs: {
      SURVEY_DESIGN: [5, 1.6], SAMPLING_TECHNIQUES: [5, 1.6], NATIONAL_ACCOUNTS: [4, 1.4],
      DATA_QUALITY_FRAMEWORKS: [4, 1.5], METADATA_STANDARDS: [4, 1.2], PYTHON: [4, 1.4],
      R_PROGRAMMING: [4, 1.2], SQL: [4, 1.4], DATA_VISUALIZATION: [4, 1.3], MACHINE_LEARNING: [3, 1.2],
      DATA_PRIVACY: [4, 1.4], LEADERSHIP: [4, 1.5], PROJECT_MANAGEMENT: [4, 1.4],
      COMMUNICATION: [4, 1.3], ETHICS: [5, 1.5], DECISION_MAKING: [4, 1.4],
    },
  },
  {
    id: 3,
    code: 'JR_STAT_OFFICER',
    title: 'Junior Statistical Officer',
    grade: 'Group B Non-Gazetted',
    description: 'Executes field scrutiny, primary data cleaning, price collection, and initial statistical tabulations.',
    reqs: {
      SURVEY_DESIGN: [3, 1.4], SAMPLING_TECHNIQUES: [3, 1.4], PRICE_STATISTICS: [3, 1.3],
      DATA_QUALITY_FRAMEWORKS: [3, 1.3], PYTHON: [2, 1.2], SQL: [2, 1.2], STATA: [3, 1.2],
      DATA_VISUALIZATION: [2, 1.1], CYBERSECURITY: [2, 1.0], DATA_PRIVACY: [3, 1.2],
      DIGITAL_SIGNATURES: [2, 1.0], COMMUNICATION: [3, 1.1], ETHICS: [4, 1.5],
    },
  },
  {
    id: 4,
    code: 'DATA_SCIENTIST_STATS',
    title: 'Data Scientist (Official Statistics)',
    grade: 'DIID Specialist',
    description: 'Builds automated ML/NLP pipelines, statistical APIs, open data platforms, and modern cloud analytics.',
    reqs: {
      SAMPLING_TECHNIQUES: [3, 1.2], DATA_QUALITY_FRAMEWORKS: [4, 1.3], METADATA_STANDARDS: [4, 1.3],
      PYTHON: [5, 1.8], SQL: [4, 1.6], MACHINE_LEARNING: [5, 1.8], ARTIFICIAL_INTELLIGENCE: [4, 1.6],
      DATA_VISUALIZATION: [4, 1.3], CLOUD_COMPUTING: [4, 1.4], APIS: [4, 1.5], OPEN_DATA: [4, 1.4],
      GIS: [3, 1.1], DATA_PRIVACY: [4, 1.5], GOVERNMENT_CLOUD: [3, 1.2],
      DIGITAL_PUBLIC_INFRASTRUCTURE: [4, 1.3], CYBERSECURITY: [3, 1.3], ETHICS: [4, 1.3],
    },
  },
  {
    id: 5,
    code: 'ASST_DIRECTOR_ISS',
    title: 'Assistant Director (ISS)',
    grade: 'Group A (ISS)',
    description: 'Indian Statistical Service officer overseeing national statistical programmes, policy advisory, and digital reform.',
    reqs: {
      SURVEY_DESIGN: [4, 1.4], SAMPLING_TECHNIQUES: [4, 1.4], NATIONAL_ACCOUNTS: [4, 1.5],
      PRICE_STATISTICS: [4, 1.3], SDG_INDICATORS: [4, 1.4], DATA_QUALITY_FRAMEWORKS: [4, 1.4],
      PYTHON: [3, 1.2], DATA_VISUALIZATION: [4, 1.3], OPEN_DATA: [4, 1.3], DATA_PRIVACY: [4, 1.4],
      DIGITAL_PUBLIC_INFRASTRUCTURE: [4, 1.3], LEADERSHIP: [5, 1.7], DECISION_MAKING: [5, 1.7],
      CHANGE_MANAGEMENT: [4, 1.5], PROJECT_MANAGEMENT: [4, 1.4], COMMUNICATION: [5, 1.5], ETHICS: [5, 1.6],
    },
  },
];

const QUESTIONS = [
  {
    id: 'Q_STAT_1', competency_code: 'SAMPLING_TECHNIQUES', competency_name: 'Sampling Techniques', category: 'Statistical Competencies',
    question: 'In large-scale NSSO socio-economic household surveys, why is Stratified Multi-Stage Sampling preferred over Simple Random Sampling?',
    options: ['I am not familiar with multi-stage sampling designs', 'It ensures every household is surveyed without needing a sampling frame', 'It improves precision across heterogeneous sub-populations while reducing field travel cost using FSU/SSU stages', 'It eliminates all non-sampling errors automatically'],
    correct_index: 2, awarded: 3,
  },
  {
    id: 'Q_STAT_2', competency_code: 'SURVEY_DESIGN', competency_name: 'Survey Design', category: 'Statistical Competencies',
    question: 'Which step is most critical before finalizing a national survey questionnaire to minimize measurement and response bias?',
    options: ['Unsure about questionnaire validation steps', 'Skipping pilot tests to save schedule time', 'Conducting cognitive pre-testing and a field pilot survey with CAPI validation rules', 'Using only open-ended questions for all numeric schedules'],
    correct_index: 2, awarded: 3,
  },
  {
    id: 'Q_STAT_3', competency_code: 'PRICE_STATISTICS', competency_name: 'Price Statistics', category: 'Statistical Competencies',
    question: "What formula is standard for compiling India's Consumer Price Index (CPI) at the elementary and upper aggregation levels?",
    options: ['Not familiar with CPI index number formulas', 'Simple arithmetic mean of raw prices across all states', 'Geometric mean (Jevons) / weighted Laspeyres-type fixed-base aggregation using base-period consumption weights', 'Harmonic mean of wholesale quantities only'],
    correct_index: 2, awarded: 4,
  },
  {
    id: 'Q_STAT_4', competency_code: 'NATIONAL_ACCOUNTS', competency_name: 'National Accounts', category: 'Statistical Competencies',
    question: 'In the System of National Accounts (SNA), how does Gross Value Added (GVA) at basic prices relate to GDP at market prices?',
    options: ['Unsure how GVA and GDP are reconciled', 'GDP = GVA - Net Taxes on Products', 'GDP at market prices = Sum of GVA at basic prices + Taxes on products - Subsidies on products', 'GVA and GDP are always numerically identical'],
    correct_index: 2, awarded: 4,
  },
  {
    id: 'Q_STAT_5', competency_code: 'DATA_QUALITY_FRAMEWORKS', competency_name: 'Data Quality Frameworks', category: 'Statistical Competencies',
    question: 'Under the UN National Quality Assurance Framework (NQAF), which combination represents core dimensions of statistical output quality?',
    options: ['Not familiar with NQAF dimensions', 'Font size, cover design, and press release length', 'Relevance, Accuracy & Reliability, Timeliness & Punctuality, Coherence & Comparability, and Accessibility', 'Only server uptime and PDF compression'],
    correct_index: 2, awarded: 3,
  },
  {
    id: 'Q_TECH_1', competency_code: 'PYTHON', competency_name: 'Python', category: 'Technical Competencies',
    question: 'When cleaning a 5-million-row NSS unit-level dataset in Python Pandas, which approach is best for handling missing survey weights and computing state aggregates?',
    options: ['I have not used Python or Pandas for data processing', 'Iterate row-by-row with a nested Python for-loop over DataFrame.iterrows()', 'Use vectorized operations, explicit NaN validation/imputation rules, and groupby().agg() with multiplier weights', 'Convert all columns to strings and export to Notepad'],
    correct_index: 2, awarded: 3,
  },
  {
    id: 'Q_TECH_2', competency_code: 'SQL', competency_name: 'SQL', category: 'Technical Competencies',
    question: 'In PostgreSQL/SQL, how would you rank districts within each state by literacy rate without collapsing rows?',
    options: ['I do not write SQL queries', 'Use DELETE followed by SELECT *', 'Use a window function such as DENSE_RANK() OVER (PARTITION BY state_code ORDER BY literacy_rate DESC)', 'Use GROUP BY state_code with no aggregate'],
    correct_index: 2, awarded: 3,
  },
  {
    id: 'Q_TECH_3', competency_code: 'MACHINE_LEARNING', competency_name: 'Machine Learning', category: 'Technical Competencies',
    question: 'When building a predictive imputation or classification model on survey microdata, why must preprocessing (scaling/imputation) be fit only on the training split?',
    options: ['No knowledge of ML validation pipelines', 'To make the training dataset smaller', 'To prevent data leakage from the test set and obtain an unbiased generalization estimate', 'Because scikit-learn rejects test sets without scaling'],
    correct_index: 2, awarded: 3,
  },
  {
    id: 'Q_TECH_4', competency_code: 'DATA_VISUALIZATION', competency_name: 'Data Visualization', category: 'Technical Competencies',
    question: 'Which chart choice best communicates compositional breakdown across time AND avoids distorting magnitude comparisons?',
    options: ['Uncertain about visualization design principles', '3D exploded pie charts with rotated labels', 'Zero-baseline bar/line charts or small multiples with clear unit annotations and accessible palettes', 'Dual-axis truncated bar charts with mismatched scales'],
    correct_index: 2, awarded: 3,
  },
  {
    id: 'Q_DIG_1', competency_code: 'DATA_PRIVACY', competency_name: 'Data Privacy', category: 'Digital Governance',
    question: "Before releasing unit-level statistical microdata for public research under India's data governance norms, what safeguard is mandatory?",
    options: ['Not familiar with Statistical Disclosure Control (SDC)', 'Publishing Aadhaar numbers and household names for transparency', 'Applying Statistical Disclosure Control (anonymization, suppression of direct/indirect identifiers, and cell thresholds)', "Zipping the raw Excel file with a shared word '1234'"],
    correct_index: 2, awarded: 3,
  },
  {
    id: 'Q_DIG_2', competency_code: 'DIGITAL_PUBLIC_INFRASTRUCTURE', competency_name: 'Digital Public Infrastructure', category: 'Digital Governance',
    question: "How do Open APIs and standards like SDMX strengthen India's Statistical Digital Public Infrastructure (DPI)?",
    options: ['Not familiar with SDMX or DPI concepts', 'They lock statistical tables inside proprietary desktop binaries', 'They enable interoperable, machine-readable exchange of official indicators across ministries and portals', 'They replace sample surveys entirely with social media polls'],
    correct_index: 2, awarded: 3,
  },
  {
    id: 'Q_BEH_1', competency_code: 'ETHICS', competency_name: 'Ethics', category: 'Behavioural and Managerial',
    question: 'Under the UN Fundamental Principles of Official Statistics, what must an officer do if pressured to delay or alter an unfavorable macroeconomic release?',
    options: ['Uncertain about statistical ethics protocols', 'Adjust the seasonal weights until the trend looks favorable', 'Uphold professional independence, scientific methods, and pre-announced release calendars without political interference', 'Delete the outlier states from the release'],
    correct_index: 2, awarded: 4,
  },
];

const SAMPLE_COURSES = [
  ['PY-01', 'Python Fundamentals', 'iGOT Karmayogi', 'Python', 'Beginner', 1, 1, 6.0, 'Core Python syntax, data structures, loops, functions, and file handling for public officers.', 'Write clean Python scripts to automate routine tabular checks.', 'https://igotkarmayogi.gov.in/#sample-py-01'],
  ['PY-02', 'Python for Data Analysis', 'NSSTA TPAC', 'Python', 'Beginner', 2, 2, 8.0, 'Handling government CSV/Excel survey exports, data types, and cleaning workflows in Python.', 'Clean and transform raw administrative & survey datasets.', 'https://nssta.mospi.gov.in/#sample-py-02'],
  ['PY-03', 'Pandas and NumPy', 'Internal Learning', 'Python', 'Intermediate', 3, 3, 10.0, 'Vectorized array math, DataFrame merges, groupby aggregations, and survey multiplier weighting.', 'Process multi-million-row NSS microdata efficiently.', 'https://internal-lms.mospi.local/#sample-py-03'],
  ['PY-04', 'Statistical Analysis using Python', 'NSSTA TPAC', 'Python', 'Intermediate', 4, 4, 12.0, 'SciPy/Statsmodels hypothesis testing, weighted survey estimation, and time-series diagnostics.', 'Conduct reproducible statistical inference in Python.', 'https://nssta.mospi.gov.in/#sample-py-04'],
  ['PY-05', 'Advanced Data Analytics', 'iGOT Karmayogi', 'Python', 'Advanced', 5, 5, 14.0, 'High-performance Parquet/Polars pipelines, automated QA reports, and production analytics.', 'Architect scalable statistical computation pipelines.', 'https://igotkarmayogi.gov.in/#sample-py-05'],
  ['SQL-01', 'Relational Databases & SQL Basics', 'iGOT Karmayogi', 'SQL', 'Beginner', 1, 1, 5.0, 'Tables, primary/foreign keys, SELECT, WHERE, and basic aggregations for official records.', 'Query structured statistical tables confidently.', 'https://igotkarmayogi.gov.in/#sample-sql-01'],
  ['SQL-02', 'Analytical SQL for Survey Microdata', 'Internal Learning', 'SQL', 'Intermediate', 3, 2, 8.0, 'Joins, CTEs, window functions (RANK, OVER), and PostgreSQL indexing on large survey tables.', 'Build state/district analytical views in PostgreSQL.', 'https://internal-lms.mospi.local/#sample-sql-02'],
  ['SQL-03', 'Enterprise Data Warehousing & pgvector', 'NSSTA TPAC', 'SQL', 'Advanced', 4, 3, 10.0, 'Query optimization, partitioning, and semantic vector search in PostgreSQL.', 'Design high-speed statistical data warehouses.', 'https://nssta.mospi.gov.in/#sample-sql-03'],
  ['ML-01', 'Foundations of Machine Learning for Public Policy', 'iGOT Karmayogi', 'Machine Learning', 'Beginner', 1, 1, 6.0, 'Supervised vs unsupervised learning concepts, bias-variance, and government use cases.', 'Identify appropriate ML tasks for official statistics.', 'https://igotkarmayogi.gov.in/#sample-ml-01'],
  ['ML-02', 'Applied Machine Learning with Scikit-learn', 'NSSTA TPAC', 'Machine Learning', 'Intermediate', 3, 2, 12.0, 'Regression, classification, cross-validation, predictive imputation, and anomaly detection.', 'Build validated ML imputation & outlier-detection models.', 'https://nssta.mospi.gov.in/#sample-ml-02'],
  ['ML-03', 'MLOps & Model Governance in Official Statistics', 'Internal Learning', 'Machine Learning', 'Advanced', 4, 3, 10.0, 'Explainable ML, drift monitoring, and reproducible model auditing for official releases.', 'Deploy transparent and auditable ML workflows.', 'https://internal-lms.mospi.local/#sample-ml-03'],
  ['AI-01', 'Generative AI & NLP in Government Operations', 'iGOT Karmayogi', 'Artificial Intelligence', 'Beginner', 2, 1, 5.0, 'NLP fundamentals, automated NIC/NCO text classification, and responsible AI guidelines.', 'Apply NLP safely for occupational and industry coding.', 'https://igotkarmayogi.gov.in/#sample-ai-01'],
  ['SD-01', 'Principles of Official Survey Design & CAPI', 'NSSTA TPAC', 'Survey Design', 'Intermediate', 3, 1, 10.0, 'Schedule drafting, cognitive testing, CAPI validation rules, and non-response control.', 'Design low-bias digital survey instruments.', 'https://nssta.mospi.gov.in/#sample-sd-01'],
  ['ST-01', 'Applied Sampling Techniques & Multiplier Estimation', 'NSSTA TPAC', 'Sampling Techniques', 'Intermediate', 3, 1, 12.0, 'Stratified multi-stage PPS sampling, sample size determination, and NSS multiplier weights.', 'Compute unbiased estimates and standard errors.', 'https://nssta.mospi.gov.in/#sample-st-01'],
  ['NA-01', 'System of National Accounts (SNA 2008) & GDP Compilation', 'NSSTA TPAC', 'National Accounts', 'Intermediate', 3, 1, 14.0, 'Production, income, and expenditure approaches, GVA, and Supply-Use Tables.', 'Compile and reconcile macroeconomic GVA/GDP tables.', 'https://nssta.mospi.gov.in/#sample-na-01'],
  ['PS-01', 'Price Index Methodology: CPI & WPI Compilation', 'NSSTA TPAC', 'Price Statistics', 'Intermediate', 3, 1, 10.0, 'Basket weighting, Jevons elementary indices, Laspeyres aggregation, and imputation.', 'Compile monthly CPI releases accurately.', 'https://nssta.mospi.gov.in/#sample-ps-01'],
  ['SDG-01', 'SDG National Indicator Framework (NIF) & Monitoring', 'iGOT Karmayogi', 'SDG Indicators', 'Intermediate', 3, 1, 6.0, 'Global & national SDG metadata, disaggregation, and inter-ministerial reporting.', 'Align departmental datasets with SDG NIF targets.', 'https://igotkarmayogi.gov.in/#sample-sdg-01'],
  ['MD-01', 'SDMX & DDI Statistical Metadata Standards', 'Internal Learning', 'Metadata Standards', 'Intermediate', 3, 1, 7.0, 'Data Structure Definitions (DSDs), DDI codebooks, and microdata cataloguing.', 'Standardize survey metadata for automated exchange.', 'https://internal-lms.mospi.local/#sample-md-01'],
  ['DQ-01', 'UN NQAF & GSBPM Data Quality Assurance', 'iGOT Karmayogi', 'Data Quality Frameworks', 'Intermediate', 3, 1, 6.0, 'Quality dimensions, GSBPM phase gates, and automated validation rules.', 'Implement end-to-end quality audits across survey phases.', 'https://igotkarmayogi.gov.in/#sample-dq-01'],
  ['R-01', 'R Programming & Survey Package Analytics', 'NSSTA TPAC', 'R Programming', 'Intermediate', 3, 1, 10.0, 'Tidyverse workflows, complex survey variance with R survey package, and RMarkdown.', 'Analyze complex survey designs reproducibly in R.', 'https://nssta.mospi.gov.in/#sample-r-01'],
  ['STATA-01', 'Stata for NSS Unit-Level Microdata', 'NSSTA TPAC', 'Stata', 'Intermediate', 3, 1, 8.0, 'Importing fixed-width/ASCII microdata, svyset declarations, and do-file automation.', 'Generate weighted NSS tables using Stata.', 'https://nssta.mospi.gov.in/#sample-stata-01'],
  ['DV-01', 'Data Visualization & Executive Dashboards', 'iGOT Karmayogi', 'Data Visualization', 'Beginner', 2, 1, 5.0, 'Chart selection grammar, color accessibility, and clear narrative design.', 'Communicate official statistics clearly to policymakers.', 'https://igotkarmayogi.gov.in/#sample-dv-01'],
  ['DV-02', 'Interactive Statistical BI & Storytelling', 'Internal Learning', 'Data Visualization', 'Intermediate', 3, 2, 8.0, 'Designing drill-down dashboards and interactive indicators for public portals.', 'Build multi-dimensional analytical dashboards.', 'https://internal-lms.mospi.local/#sample-dv-02'],
  ['CYB-01', 'Cybersecurity Hygiene for Government Officers', 'iGOT Karmayogi', 'Cybersecurity', 'Beginner', 2, 1, 4.0, 'Endpoint security, phishing defense, RBAC, and incident escalation norms.', 'Follow government cybersecurity best practices.', 'https://igotkarmayogi.gov.in/#sample-cyb-01'],
  ['DP-01', 'DPDP Act & Statistical Disclosure Control (SDC)', 'NSSTA TPAC', 'Data Privacy', 'Intermediate', 3, 1, 7.0, 'Microdata anonymization, k-anonymity, cell suppression, and DPDP compliance.', 'Protect respondent confidentiality in public microdata.', 'https://nssta.mospi.gov.in/#sample-dp-01'],
  ['DPI-01', 'Digital Public Infrastructure & Data Exchanges', 'iGOT Karmayogi', 'Digital Public Infrastructure', 'Intermediate', 3, 1, 5.0, 'India Stack principles, interoperable registries, and consent-driven data sharing.', 'Leverage DPI architecture for statistical integration.', 'https://igotkarmayogi.gov.in/#sample-dpi-01'],
  ['CM-01', 'Statistical Communication & Policy Briefing', 'iGOT Karmayogi', 'Communication', 'Intermediate', 3, 1, 5.0, 'Translating complex statistical findings into concise executive briefs.', 'Present findings clearly to senior leadership.', 'https://igotkarmayogi.gov.in/#sample-cm-01'],
  ['PM-01', 'Project Management for National Survey Cycles', 'NSSTA TPAC', 'Project Management', 'Intermediate', 3, 1, 7.0, 'Milestone scheduling, field monitoring, and risk mitigation for surveys.', 'Deliver statistical projects on schedule.', 'https://nssta.mospi.gov.in/#sample-pm-01'],
  ['ET-01', 'Ethics & UN Fundamental Principles of Official Statistics', 'iGOT Karmayogi', 'Ethics', 'Intermediate', 4, 1, 4.0, 'Professional independence, objectivity, confidentiality, and public trust.', 'Uphold ethical standards in official releases.', 'https://igotkarmayogi.gov.in/#sample-et-01'],
  ['LD-01', 'Public Sector Leadership & Team Mentoring', 'iGOT Karmayogi', 'Leadership', 'Intermediate', 3, 1, 6.0, 'Leading multidisciplinary statistical teams, delegation, and constructive feedback.', 'Lead survey and analytics teams effectively.', 'https://igotkarmayogi.gov.in/#sample-ld-01'],
].map((r, idx) => ({
  id: idx + 1,
  code: r[0],
  title: r[1],
  provider: r[2],
  is_sample_catalogue: true,
  related_skill: r[3],
  difficulty_level: r[4],
  target_level: r[5],
  sequence_order: r[6],
  duration_hours: r[7],
  description: r[8],
  expected_outcome: r[9],
  course_url: r[10],
}));

const SEED_USERS = [
  {
    id: 1, email: 'learner@mospi.gov.in', full_name: 'Piyush Yadav', role: 'Learner',
    emp_id: 'MOSPI-SO-2024-014', dept: 'National Sample Survey Office (NSSO)', designation: 'Statistical Officer', job_role: 'Statistical Officer',
    assignment: 'Unit-level validation and tabulation for PLFS & Household Consumption Expenditure Survey using CAPI schedules.',
    qualification: 'M.Sc. in Statistics, University of Delhi; Post-Graduate Certificate in Official Statistics',
    exp_years: 3.5, exp_summary: '3.5 years supervising NSSO field scrutiny, sampling frame checks, basic SQL queries, and introductory Python scripts for CSV validation.',
    prev_training: 'NSSTA Induction Training on Sampling; iGOT Karmayogi Ethics in Public Service',
    tech_skills: ['Python', 'SQL', 'Stata', 'Data Visualization'],
    stat_skills: ['Survey Design', 'Sampling Techniques', 'Data Quality Frameworks', 'Labour Statistics'],
    beh_skills: ['Communication', 'Ethics', 'Project Management'],
    goals: 'Transition into automated Python analytics, master Machine Learning for survey imputation, and strengthen SQL warehousing.',
    verified: { SURVEY_DESIGN: 3, SAMPLING_TECHNIQUES: 3, ETHICS: 4, PYTHON: 2, SQL: 1, MACHINE_LEARNING: 0 },
    progress: { 1: { status: 'completed', pct: 100 }, 29: { status: 'completed', pct: 100 }, 2: { status: 'in_progress', pct: 45 } },
  },
  {
    id: 2, email: 'priya.nair@mospi.gov.in', full_name: 'Priya Nair', role: 'Learner',
    emp_id: 'MOSPI-DS-2023-007', dept: 'Data Informatics & Innovation Division (DIID)', designation: 'Data Scientist', job_role: 'Data Scientist (Official Statistics)',
    assignment: 'Building automated NIC/NCO text classification APIs and open microdata dissemination services.',
    qualification: 'M.Tech in Data Science & Engineering',
    exp_years: 4.5, exp_summary: 'Developed Python FastAPI services, PostgreSQL pipelines, and scikit-learn NLP classifiers for administrative records.',
    prev_training: 'Applied Machine Learning with Scikit-learn; DPDP Act Workshop',
    tech_skills: ['Python', 'SQL', 'Machine Learning', 'APIs', 'Artificial Intelligence'],
    stat_skills: ['Data Quality Frameworks', 'Metadata Standards'],
    beh_skills: ['Communication', 'Ethics'],
    goals: 'Master MeghRaj Government Cloud, FAIR Open Data standards, and Statistical Disclosure Control.',
    verified: { PYTHON: 4, SQL: 4, MACHINE_LEARNING: 4, APIS: 3 },
    progress: { 9: { status: 'completed', pct: 100 }, 25: { status: 'in_progress', pct: 45 } },
  },
  {
    id: 3, email: 'rajesh.verma@mospi.gov.in', full_name: 'Rajesh Verma', role: 'Learner',
    emp_id: 'MOSPI-JSO-2025-042', dept: 'Price Statistics Division (PSD)', designation: 'Junior Statistical Officer', job_role: 'Junior Statistical Officer',
    assignment: 'Monthly retail price verification, CPI market basket checks, and Stata tabulation.',
    qualification: 'B.Sc. (Hons) Statistics',
    exp_years: 1.8, exp_summary: '1.8 years in state CPI field price collection and preliminary data validation.',
    prev_training: 'NSSTA Foundation Course for JSO',
    tech_skills: ['Stata', 'Data Visualization'],
    stat_skills: ['Price Statistics', 'Survey Design', 'Data Quality Frameworks'],
    beh_skills: ['Ethics', 'Communication'],
    goals: 'Learn Python and SQL to automate CPI outlier detection and improve sampling skills.',
    verified: { PRICE_STATISTICS: 3, ETHICS: 3 },
    progress: { 24: { status: 'completed', pct: 100 }, 1: { status: 'in_progress', pct: 45 } },
  },
  {
    id: 4, email: 'meera.iyer@mospi.gov.in', full_name: 'Meera Iyer', role: 'Learner',
    emp_id: 'MOSPI-SSO-2019-011', dept: 'National Accounts Division (NAD)', designation: 'Senior Statistical Officer', job_role: 'Senior Statistical Officer',
    assignment: 'Compiling quarterly GVA estimates, Supply-Use Table reconciliation, and leading a 12-member analytical unit.',
    qualification: 'M.Stat, Indian Statistical Institute (ISI)',
    exp_years: 9.0, exp_summary: '9 years in macroeconomic compilation, R & Stata estimation, NQAF audits, and supervising survey teams.',
    prev_training: 'NSSTA National Accounts Advanced Workshop; iGOT Leadership Track',
    tech_skills: ['R Programming', 'Stata', 'SQL', 'Data Visualization'],
    stat_skills: ['National Accounts', 'Survey Design', 'Sampling Techniques', 'Data Quality Frameworks'],
    beh_skills: ['Leadership', 'Project Management', 'Decision Making', 'Ethics'],
    goals: 'Adopt Python & Machine Learning for macroeconomic nowcasting and lead digital change.',
    verified: { NATIONAL_ACCOUNTS: 4, SAMPLING_TECHNIQUES: 4, LEADERSHIP: 4, ETHICS: 5 },
    progress: { 15: { status: 'completed', pct: 100 }, 19: { status: 'completed', pct: 100 }, 3: { status: 'in_progress', pct: 45 } },
  },
  {
    id: 5, email: 'trainer@nssta.gov.in', full_name: 'Ankit Singh', role: 'Trainer',
    emp_id: 'NSSTA-FAC-2018-003', dept: 'National Statistical Systems Training Academy (NSSTA)', designation: 'Joint Director & Faculty', job_role: 'Assistant Director (ISS)',
    assignment: 'Designing TPAC training curricula, mentoring ISS/SSS cohorts, and verifying officer competencies.',
    qualification: 'Ph.D. in Statistics, Indian Statistical Service (ISS)',
    exp_years: 12.0, exp_summary: '12 years designing official statistics capacity-building programmes across sampling, national accounts, and Python/R.',
    prev_training: 'UNSIAP Training of Trainers; iGOT Change Management',
    tech_skills: ['Python', 'R Programming', 'SQL', 'Data Visualization'],
    stat_skills: ['Survey Design', 'Sampling Techniques', 'National Accounts', 'SDG Indicators', 'Data Quality Frameworks'],
    beh_skills: ['Leadership', 'Communication', 'Ethics', 'Change Management'],
    goals: 'Align NSSTA TPAC modules with AI-driven skill gap analytics across MoSPI divisions.',
    verified: { SURVEY_DESIGN: 5, SAMPLING_TECHNIQUES: 5, LEADERSHIP: 5, ETHICS: 5 },
    progress: { 29: { status: 'completed', pct: 100 } },
  },
  {
    id: 6, email: 'admin@mospi.gov.in', full_name: 'Sudarshan Sharma', role: 'Administrator',
    emp_id: 'MOSPI-ADM-2016-001', dept: 'Data Informatics & Innovation Division (DIID)', designation: 'Director (Capacity & Digital Transformation)', job_role: 'Assistant Director (ISS)',
    assignment: 'Overseeing MoSPI workforce competency strategy, role frameworks, and iGOT/NSSTA training governance.',
    qualification: 'M.Stat (ISI), Indian Statistical Service (ISS)',
    exp_years: 14.0, exp_summary: '14 years in national statistical infrastructure, open data portals, governance, and workforce capacity planning.',
    prev_training: 'Digital Public Infrastructure Executive Program; Cybersecurity Governance',
    tech_skills: ['Python', 'SQL', 'Open Data', 'APIs', 'Data Visualization'],
    stat_skills: ['National Accounts', 'SDG Indicators', 'Data Quality Frameworks'],
    beh_skills: ['Leadership', 'Decision Making', 'Change Management', 'Ethics', 'Project Management'],
    goals: 'Close emerging AI, Data Privacy, and Digital Governance gaps across all statistical cadres.',
    verified: { LEADERSHIP: 5, DECISION_MAKING: 5, ETHICS: 5, OPEN_DATA: 4, DATA_PRIVACY: 4 },
    progress: { 26: { status: 'completed', pct: 100 }, 29: { status: 'completed', pct: 100 } },
  },
];

function phraseMatch(term, text) {
  const t = (term || '').toLowerCase().trim();
  const s = (text || '').toLowerCase();
  if (!t || !s) return false;
  const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rx = new RegExp(`(?<![a-z0-9])${esc}(?![a-z0-9])`, 'i');
  return rx.test(s);
}

function tokenOverlapSim(a, b) {
  const tok = (str) => new Set((str || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2));
  const sa = tok(a);
  const sb = tok(b);
  if (!sa.size || !sb.size) return 0;
  let inter = 0;
  sa.forEach((w) => { if (sb.has(w)) inter += 1; });
  return Math.min(1, inter / Math.sqrt(sa.size * sb.size));
}

function buildInitialState() {
  const roleMatrix = {};
  ROLES_SEED.forEach((r) => {
    roleMatrix[r.id] = {};
    Object.entries(r.reqs).forEach(([code, [reqLvl, weight]]) => {
      const comp = COMPETENCIES_SEED.find((c) => c.code === code);
      if (comp) roleMatrix[r.id][comp.id] = { required_level: reqLvl, priority_weight: weight };
    });
  });

  const state = {
    competencies: COMPETENCIES_SEED,
    roles: ROLES_SEED.map(({ reqs, ...rest }) => rest),
    roleMatrix,
    profiles: {},
    userCompetencies: {},
    assessments: {},
    progress: {},
  };

  SEED_USERS.forEach((u) => {
    const deptObj = DEPARTMENTS.find((d) => d.name === u.dept) || DEPARTMENTS[0];
    const roleObj = state.roles.find((r) => r.title === u.job_role) || state.roles[0];
    state.profiles[u.id] = {
      id: u.id,
      user_id: u.id,
      employee_id: u.emp_id,
      name: u.full_name,
      email: u.email,
      department_id: deptObj.id,
      department_name: deptObj.name,
      designation: u.designation,
      job_role_id: roleObj.id,
      job_role_title: roleObj.title,
      current_assignment: u.assignment,
      educational_qualification: u.qualification,
      work_experience_years: u.exp_years,
      work_experience_summary: u.exp_summary,
      previous_training: u.prev_training,
      existing_technical_skills: u.tech_skills,
      statistical_skills: u.stat_skills,
      behavioural_skills: u.beh_skills,
      career_goals: u.goals,
      updated_at: new Date().toISOString(),
    };
    state.progress[u.id] = { ...u.progress };
    state.assessments[u.id] = [];
    runAiAssessmentInState(state, u.id);
    Object.entries(u.verified).forEach(([code, lvl]) => {
      const comp = state.competencies.find((c) => c.code === code);
      if (comp && state.userCompetencies[u.id][comp.id]) {
        const uc = state.userCompetencies[u.id][comp.id];
        uc.verified_level = lvl;
        uc.current_level = lvl;
        uc.source_type = 'assessment_verified';
        uc.confidence_score = 0.94;
        uc.explanation = `Assessment-verified Level ${lvl} (${LEVEL_LABELS[lvl]}) from NSSTA/MoSPI baseline evaluation.`;
      }
    });
  });

  return state;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  const initial = buildInitialState();
  saveState(initial);
  return initial;
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function runAiAssessmentInState(state, userId) {
  const prof = state.profiles[userId];
  const declared = [...(prof.existing_technical_skills || []), ...(prof.statistical_skills || []), ...(prof.behavioural_skills || [])].join(', ');
  const expText = `${prof.designation} ${prof.current_assignment} ${prof.work_experience_summary}`;
  const eduText = `${prof.educational_qualification} ${prof.previous_training}`;
  const fullText = `${declared} ${expText} ${eduText} ${prof.career_goals}`;
  const years = Number(prof.work_experience_years || 0);

  if (!state.userCompetencies[userId]) state.userCompetencies[userId] = {};
  let scoreSum = 0;
  let detected = 0;

  state.competencies.forEach((comp) => {
    const terms = [comp.name, ...(comp.keywords || [])];
    const inDecl = terms.some((t) => phraseMatch(t, declared));
    const inExp = terms.some((t) => phraseMatch(t, expText));
    const inEdu = terms.some((t) => phraseMatch(t, eduText));
    const sim = tokenOverlapSim(fullText, `${comp.name} ${comp.description} ${(comp.keywords || []).join(' ')}`);

    let inferred = 0;
    const evidence = [];
    if (inDecl) { inferred = Math.max(inferred, 2); evidence.push('listed in self-declared skills'); }
    if (inExp) {
      inferred = Math.max(inferred, years >= 6 && (inDecl || inEdu) ? 3 : 2);
      evidence.push('evidenced in current assignment / work experience');
    }
    if (inEdu) {
      inferred = Math.max(inferred, 2);
      if (inExp || years >= 4) inferred = Math.min(3, inferred + 1);
      evidence.push('supported by qualification or previous training');
    }
    if (inferred === 0 && sim >= 0.25) {
      inferred = 1;
      evidence.push(`semantic context match (${sim.toFixed(2)})`);
    }

    const existing = state.userCompetencies[userId][comp.id];
    const verified = existing?.verified_level ?? null;
    const current = verified !== null ? verified : inferred;
    const sourceType = verified !== null ? 'assessment_verified' : (inDecl && !inExp && !inEdu ? 'self_declared' : 'ai_inferred');
    if (current > 0) detected += 1;
    scoreSum += (current / 5) * 100;

    state.userCompetencies[userId][comp.id] = {
      id: comp.id,
      user_id: userId,
      competency_id: comp.id,
      competency_name: comp.name,
      category: comp.category,
      current_level: current,
      self_declared_level: inDecl ? 2 : existing?.self_declared_level ?? null,
      ai_inferred_level: inferred,
      verified_level: verified,
      source_type: sourceType,
      confidence_score: verified !== null ? 0.94 : Number((0.5 + sim * 0.35).toFixed(2)),
      explanation: verified !== null
        ? `Assessment-verified Level ${current} (${LEVEL_LABELS[current]}). AI independently inferred Level ${inferred}.`
        : evidence.length
        ? `${sourceType === 'self_declared' ? 'Self-declared' : 'AI-inferred'} Level ${current} (${LEVEL_LABELS[current]}): ${evidence.join('; ')}. Conservatively capped pending verification.`
        : `AI-inferred Level 0 (No Knowledge): no strong profile evidence found.`,
      updated_at: new Date().toISOString(),
    };
  });

  const overall = Number((scoreSum / state.competencies.length).toFixed(1));
  const record = {
    id: Date.now(),
    user_id: userId,
    assessment_type: 'ai_profile_analysis',
    overall_score: overall,
    skills_evaluated_count: state.competencies.length,
    summary: `AI Profile Analysis evaluated ${state.competencies.length} competencies and identified ${detected} active skills (raw index ${overall}%).`,
    details: { detected },
    created_at: new Date().toISOString(),
  };
  state.assessments[userId] = [record, ...(state.assessments[userId] || [])].slice(0, 10);
  return record;
}

function computeGapReport(state, userId) {
  const prof = state.profiles[userId];
  const roleObj = state.roles.find((r) => r.title === prof.job_role_title) || state.roles[0];
  const matrix = state.roleMatrix[roleObj.id] || {};
  const userComps = state.userCompetencies[userId] || {};

  let weightedAttained = 0;
  let weightedRequired = 0;
  const domainAccum = {};
  const missing = [];
  const weak = [];
  const critical = [];
  const achieved = [];
  const priorityCounts = { Critical: 0, High: 0, Medium: 0, Achieved: 0 };
  const items = [];

  Object.entries(matrix).forEach(([compIdStr, req]) => {
    const compId = Number(compIdStr);
    const comp = state.competencies.find((c) => c.id === compId);
    if (!comp || req.required_level === 0) return;
    const uc = userComps[compId];
    const current = uc ? uc.current_level : 0;
    const gap = Math.max(0, req.required_level - current);

    weightedAttained += Math.min(current, req.required_level) * req.priority_weight;
    weightedRequired += req.required_level * req.priority_weight;

    if (!domainAccum[comp.category]) domainAccum[comp.category] = { cur: 0, req: 0, cnt: 0, gaps: 0 };
    domainAccum[comp.category].cur += current;
    domainAccum[comp.category].req += req.required_level;
    domainAccum[comp.category].cnt += 1;
    if (gap > 0) domainAccum[comp.category].gaps += 1;

    let priority = 'Medium';
    if (gap === 0) priority = 'Achieved';
    else if (gap >= 2 || (gap >= 1 && req.priority_weight >= 1.5) || (current === 0 && req.required_level >= 2)) priority = 'Critical';
    else if (gap === 1 && req.required_level >= 3) priority = 'High';
    priorityCounts[priority] += 1;

    const item = {
      competency_id: comp.id,
      competency_name: comp.name,
      category: comp.category,
      required_level: req.required_level,
      required_label: LEVEL_LABELS[req.required_level],
      current_level: current,
      current_label: LEVEL_LABELS[current],
      gap,
      priority,
      priority_weight: req.priority_weight,
      source_type: uc ? uc.source_type : 'not_assessed',
      is_emerging: comp.is_emerging,
    };
    items.push(item);
    if (req.required_level > 0 && current === 0) missing.push(item);
    if (gap >= 1 && current > 0) weak.push(item);
    if (priority === 'Critical') critical.push(item);
    if (gap === 0) achieved.push(item);
  });

  items.sort((a, b) => b.gap - a.gap || b.priority_weight - a.priority_weight);
  critical.sort((a, b) => b.gap - a.gap || b.priority_weight - a.priority_weight);

  const overallScore = Number(((weightedAttained / Math.max(1, weightedRequired)) * 100).toFixed(1));
  const domainScores = {};
  Object.entries(domainAccum).forEach(([cat, d]) => {
    domainScores[cat] = {
      current_avg: Number((d.cur / d.cnt).toFixed(2)),
      required_avg: Number((d.req / d.cnt).toFixed(2)),
      attainment_percent: Math.min(100, Number(((d.cur / Math.max(1, d.req)) * 100).toFixed(1))),
      gap_count: d.gaps,
      total_competencies: d.cnt,
    };
  });

  return {
    id: userId,
    user_id: userId,
    job_role_title: roleObj.title,
    overall_competency_score: overallScore,
    domain_scores: domainScores,
    missing_skills: missing,
    weak_competencies: weak,
    critical_skill_gaps: critical,
    achieved_competencies: achieved,
    priority_breakdown: priorityCounts,
    detailed_items: items,
    narrative_summary: `For '${roleObj.title}', your weighted competency attainment is ${overallScore}%. ${achieved.length} of ${items.length} competencies meet requirements, ${missing.length} are missing (Level 0), and ${critical.length} are Critical priority gaps.`,
    created_at: new Date().toISOString(),
  };
}

function computeRecommendations(state, userId, gapReport) {
  const prof = state.profiles[userId];
  const prog = state.progress[userId] || {};
  const userCtx = `${prof.job_role_title} ${prof.department_name} ${prof.current_assignment} ${prof.career_goals}`;
  const gapByName = {};
  gapReport.detailed_items.forEach((it) => { gapByName[it.competency_name.toLowerCase()] = it; });

  const recs = [];
  SAMPLE_COURSES.forEach((res) => {
    const gapItem = gapByName[res.related_skill.toLowerCase()];
    const gapVal = gapItem ? gapItem.gap : 0;
    const cur = gapItem ? gapItem.current_level : 0;
    const req = gapItem ? gapItem.required_level : 2;
    const wt = gapItem ? gapItem.priority_weight : 1.0;
    const sem = Number(tokenOverlapSim(userCtx, `${res.title} ${res.related_skill} ${res.description}`).toFixed(3));
    if (gapVal === 0 && sem < 0.2) return;

    const gapScore = gapVal > 0 ? Math.min(1, (gapVal / 4) * (wt / 1.5)) : 0.1;
    const idealNext = Math.min(5, cur + 1);
    const diffAlign = res.target_level <= cur && gapVal > 0 ? 0.25 : Math.max(0.2, 1 - 0.22 * Math.abs(res.target_level - idealNext));
    const pObj = prog[res.id];
    const isDone = pObj?.status === 'completed';
    const novelty = isDone ? 0.15 : 1.0;

    const score = Number(((0.45 * gapScore + 0.25 * sem + 0.2 * diffAlign + 0.1 * novelty) * 100).toFixed(1));
    const priority = gapVal >= 2 || gapItem?.priority === 'Critical' ? 'Critical' : gapVal === 1 && req >= 3 ? 'High' : gapVal >= 1 ? 'Medium' : 'Low';

    recs.push({
      id: res.id,
      resource_id: res.id,
      ...res,
      priority,
      relevance_score: score,
      semantic_similarity: sem,
      gap_addressed: gapVal,
      reason: `Addresses '${res.related_skill}' skill gap of ${gapVal} level(s) (Current: ${cur}/5 -> Required: ${req}/5 for ${prof.job_role_title}). ${res.difficulty_level} module aligns with your current stage.`,
      score_breakdown: {
        gap_component: Number((gapScore * 45).toFixed(1)),
        semantic_component: Number((sem * 25).toFixed(1)),
        difficulty_alignment: Number((diffAlign * 20).toFixed(1)),
        novelty_component: Number((novelty * 10).toFixed(1)),
      },
      progress_status: pObj?.status || 'pending',
      progress_percent: pObj?.pct || 0,
    });
  });

  recs.sort((a, b) => b.gap_addressed - a.gap_addressed || b.relevance_score - a.relevance_score);
  return recs.slice(0, 18);
}

function computePathways(state, userId, gapReport) {
  const prog = state.progress[userId] || {};
  const topGaps = gapReport.detailed_items.filter((i) => i.gap > 0).slice(0, 4);
  let totalSteps = 0;
  let completedSteps = 0;
  let inProgSteps = 0;

  const pathways = topGaps.map((item, idx) => {
    const matched = SAMPLE_COURSES
      .filter((r) => r.related_skill.toLowerCase() === item.competency_name.toLowerCase())
      .sort((a, b) => a.target_level - b.target_level || a.sequence_order - b.sequence_order);

    const steps = matched.map((r, sIdx) => {
      const p = prog[r.id];
      const st = p?.status || 'pending';
      const pct = p?.pct || 0;
      totalSteps += 1;
      if (st === 'completed') completedSteps += 1;
      else if (st === 'in_progress') inProgSteps += 1;
      return {
        step_number: sIdx + 1,
        resource_id: r.id,
        code: r.code,
        title: r.title,
        provider: r.provider,
        is_sample_catalogue: true,
        difficulty_level: r.difficulty_level,
        target_level: r.target_level,
        duration_hours: r.duration_hours,
        expected_outcome: r.expected_outcome,
        status: st,
        progress_percent: pct,
      };
    });

    const pwPct = steps.length ? Number((steps.reduce((acc, s) => acc + s.progress_percent, 0) / steps.length).toFixed(1)) : 0;
    return {
      id: idx + 1,
      title: `${item.competency_name} Mastery Pathway`,
      target_competency: item.competency_name,
      current_level: item.current_level,
      target_level: item.required_level,
      expected_improvement: item.gap,
      pathway_progress_percent: pwPct,
      steps,
    };
  }).filter((p) => p.steps.length > 0);

  return {
    pathways,
    summary: {
      total_courses: totalSteps,
      completed: completedSteps,
      in_progress: inProgSteps,
      pending: Math.max(0, totalSteps - completedSteps - inProgSteps),
      progress_percent: totalSteps ? Number(((completedSteps / totalSteps) * 100).toFixed(1)) : 0,
    },
  };
}

export const STATIC_PERSONAS = SEED_USERS.filter((u) => [1, 5, 6].includes(u.id)).map((u) => ({
  id: u.id,
  email: u.email,
  full_name: u.full_name,
  role: u.role,
  designation: u.designation,
  department_name: u.dept,
}));

export async function handleStaticRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const state = loadState();
  const [cleanPath, queryStr] = path.split('?');
  const params = new URLSearchParams(queryStr || '');

  if (cleanPath === '/api/departments') return DEPARTMENTS;
  if (cleanPath === '/api/roles') return state.roles;

  if (cleanPath === '/api/integrations/status') {
    return {
      integrations: [
        { provider: 'iGOT Karmayogi', live_api_configured: false, mode: 'sample_catalogue_fallback', note: 'Sample catalogue mode (Static Netlify Deployment).' },
        { provider: 'NSSTA TPAC', live_api_configured: false, mode: 'sample_catalogue_fallback', note: 'Sample catalogue mode (Static Netlify Deployment).' },
      ],
    };
  }

  if (cleanPath === '/api/competencies' && method === 'GET') {
    const cat = params.get('category');
    return cat ? state.competencies.filter((c) => c.category === cat) : state.competencies;
  }

  if (cleanPath === '/api/competencies' && method === 'POST') {
    const newComp = {
      id: state.competencies.length + 1,
      code: (body.code || 'CUSTOM').toUpperCase(),
      name: body.name,
      category: body.category,
      description: body.description,
      keywords: body.keywords || [],
      is_emerging: Boolean(body.is_emerging),
    };
    state.competencies.push(newComp);
    saveState(state);
    return newComp;
  }

  if (cleanPath.startsWith('/api/competencies/user/')) {
    const uid = Number(cleanPath.split('/').pop());
    return Object.values(state.userCompetencies[uid] || {});
  }

  if (cleanPath.startsWith('/api/roles/') && cleanPath.endsWith('/competencies')) {
    const roleId = Number(cleanPath.split('/')[3]);
    const roleObj = state.roles.find((r) => r.id === roleId) || state.roles[0];
    if (method === 'PUT') {
      state.roleMatrix[roleObj.id] = {};
      (body.requirements || []).forEach((r) => {
        if (r.required_level > 0) {
          state.roleMatrix[roleObj.id][r.competency_id] = {
            required_level: r.required_level,
            priority_weight: r.priority_weight || 1.2,
          };
        }
      });
      saveState(state);
      return { message: `Updated competency requirements for ${roleObj.title}.` };
    }
    const reqs = Object.entries(state.roleMatrix[roleObj.id] || {}).map(([cid, val]) => {
      const comp = state.competencies.find((c) => c.id === Number(cid));
      return {
        id: Number(cid),
        competency_id: Number(cid),
        competency_name: comp?.name || '',
        category: comp?.category || '',
        required_level: val.required_level,
        priority_weight: val.priority_weight,
      };
    });
    return { job_role: roleObj, requirements: reqs };
  }

  if (cleanPath.startsWith('/api/profile/')) {
    const uid = Number(cleanPath.split('/').pop());
    if (method === 'PUT') {
      const dept = DEPARTMENTS.find((d) => d.name === body.department_name);
      const roleObj = state.roles.find((r) => r.title === body.job_role_title);
      state.profiles[uid] = {
        ...state.profiles[uid],
        ...body,
        department_id: dept?.id || 1,
        job_role_id: roleObj?.id || 1,
        updated_at: new Date().toISOString(),
      };
      saveState(state);
    }
    return state.profiles[uid];
  }

  if (cleanPath === '/api/assessment/questions') {
    return QUESTIONS.map(({ correct_index, awarded, ...q }) => q);
  }

  if (cleanPath === '/api/assessment' && method === 'POST') {
    const uid = body.user_id || 1;
    let res;
    if (body.mode === 'ai_profile_analysis') {
      res = runAiAssessmentInState(state, uid);
    } else if (body.mode === 'questionnaire') {
      let correct = 0;
      const items = (body.questionnaire_answers || []).map((ans) => {
        const q = QUESTIONS.find((x) => x.id === ans.question_id);
        const ok = q && ans.selected_option_index === q.correct_index;
        if (ok) correct += 1;
        const lvl = ok ? q.awarded : ans.selected_option_index > 0 ? 1 : 0;
        const comp = q ? state.competencies.find((c) => c.code === q.competency_code) : null;
        if (comp && state.userCompetencies[uid][comp.id]) {
          Object.assign(state.userCompetencies[uid][comp.id], {
            verified_level: lvl,
            current_level: lvl,
            source_type: 'assessment_verified',
            confidence_score: 0.92,
            explanation: `Questionnaire verified (${q.id}): ${ok ? 'Correct' : 'Introductory'} -> Verified Level ${lvl}.`,
          });
        }
        return { question_id: ans.question_id, is_correct: ok, awarded_level: lvl };
      });
      const pct = Number(((correct / Math.max(1, items.length)) * 100).toFixed(1));
      res = {
        id: Date.now(), user_id: uid, assessment_type: 'questionnaire', overall_score: pct,
        skills_evaluated_count: items.length,
        summary: `Competency Questionnaire completed: ${correct}/${items.length} correct (${pct}% accuracy).`,
        details: { items }, created_at: new Date().toISOString(),
      };
      state.assessments[uid] = [res, ...(state.assessments[uid] || [])].slice(0, 10);
    } else {
      const items = body.manual_skills || [];
      items.forEach((m) => {
        if (state.userCompetencies[uid][m.competency_id]) {
          const uc = state.userCompetencies[uid][m.competency_id];
          uc.self_declared_level = m.level;
          if (uc.verified_level === null) {
            uc.current_level = m.level;
            uc.source_type = 'self_declared';
          }
          uc.explanation = `Manual self-assessment set Level ${m.level} (${LEVEL_LABELS[m.level]}).`;
        }
      });
      const avg = Number((((items.reduce((a, b) => a + b.level, 0)) / Math.max(1, items.length)) / 5 * 100).toFixed(1));
      res = {
        id: Date.now(), user_id: uid, assessment_type: 'manual_assessment', overall_score: avg,
        skills_evaluated_count: items.length,
        summary: `Manual self-assessment saved across ${items.length} competencies (${avg}%).`,
        details: {}, created_at: new Date().toISOString(),
      };
      state.assessments[uid] = [res, ...(state.assessments[uid] || [])].slice(0, 10);
    }
    saveState(state);
    return res;
  }

  if (cleanPath.startsWith('/api/assessment/')) {
    const uid = Number(cleanPath.split('/').pop());
    return state.assessments[uid] || [];
  }

  if (cleanPath === '/api/skill-gap/analyze' && method === 'POST') {
    return computeGapReport(state, body.user_id || 1);
  }
  if (cleanPath.startsWith('/api/skill-gap/')) {
    const uid = Number(cleanPath.split('/').pop());
    return computeGapReport(state, uid);
  }

  if (cleanPath === '/api/recommendations/generate' && method === 'POST') {
    const uid = body.user_id || 1;
    return computeRecommendations(state, uid, computeGapReport(state, uid));
  }
  if (cleanPath.startsWith('/api/recommendations/')) {
    const uid = Number(cleanPath.split('/').pop());
    return computeRecommendations(state, uid, computeGapReport(state, uid));
  }
  if (cleanPath.startsWith('/api/learning-path/')) {
    const uid = Number(cleanPath.split('/').pop());
    return computePathways(state, uid, computeGapReport(state, uid));
  }

  if (cleanPath === '/api/learning-progress' && method === 'POST') {
    const uid = body.user_id || 1;
    if (!state.progress[uid]) state.progress[uid] = {};
    const pct = body.status === 'completed' ? 100 : body.status === 'pending' ? 0 : body.progress_percent || 50;
    state.progress[uid][body.resource_id] = { status: body.status, pct };
    saveState(state);
    return { message: 'Updated progress.', resource_id: body.resource_id, status: body.status, progress_percent: pct };
  }

  if (cleanPath.startsWith('/api/dashboard/learner/')) {
    const uid = Number(cleanPath.split('/').pop());
    const prof = state.profiles[uid];
    const gap = computeGapReport(state, uid);
    const recs = computeRecommendations(state, uid, gap);
    const lpath = computePathways(state, uid, gap);
    const ucs = Object.values(state.userCompetencies[uid] || {});
    const vBreak = {};
    ucs.filter((u) => u.current_level > 0).forEach((u) => { vBreak[u.source_type] = (vBreak[u.source_type] || 0) + 1; });

    return {
      user: { id: uid, full_name: prof.name, email: prof.email, role: SEED_USERS.find((s) => s.id === uid)?.role || 'Learner', designation: prof.designation, job_role_title: prof.job_role_title, department_name: prof.department_name },
      profile_complete: true,
      overall_competency_score: gap.overall_competency_score,
      skills_assessed_count: ucs.filter((u) => u.current_level > 0).length,
      total_framework_skills: ucs.length,
      skills_requiring_improvement: gap.weak_competencies.length + gap.missing_skills.length,
      critical_gaps_count: gap.critical_skill_gaps.length,
      achieved_count: gap.achieved_competencies.length,
      verification_breakdown: vBreak,
      domain_scores: gap.domain_scores,
      competency_distribution: Object.entries(gap.domain_scores).map(([domain, vals]) => ({ domain, ...vals })),
      critical_skill_gaps: gap.critical_skill_gaps.slice(0, 6),
      recommended_courses: recs.slice(0, 6),
      learning_path: lpath,
      recent_assessments: (state.assessments[uid] || []).slice(0, 5),
    };
  }

  if (cleanPath === '/api/dashboard/admin') {
    const deptFilter = params.get('department');
    const roleFilter = params.get('job_role');
    const profiles = Object.values(state.profiles).filter((p) => {
      if (deptFilter && p.department_name !== deptFilter) return false;
      if (roleFilter && p.job_role_title !== roleFilter) return false;
      return true;
    });

    const deptScores = {};
    const roleGaps = {};
    const missingCount = {};
    const emergingCount = {};
    const providerCounts = {};
    let totalRecs = 0;
    let completedMod = 0;
    let inProgMod = 0;
    let totalMod = 0;
    let scoreSum = 0;

    const directory = profiles.map((p) => {
      const gap = computeGapReport(state, p.user_id);
      const recs = computeRecommendations(state, p.user_id, gap);
      scoreSum += gap.overall_competency_score;
      totalRecs += recs.length;
      recs.forEach((r) => { providerCounts[r.provider] = (providerCounts[r.provider] || 0) + 1; });

      Object.values(state.progress[p.user_id] || {}).forEach((pr) => {
        totalMod += 1;
        if (pr.status === 'completed') completedMod += 1;
        else if (pr.status === 'in_progress') inProgMod += 1;
      });

      if (!deptScores[p.department_name]) deptScores[p.department_name] = [];
      deptScores[p.department_name].push(gap.overall_competency_score);

      if (!roleGaps[p.job_role_title]) roleGaps[p.job_role_title] = { employees: 0, sum: 0, crits: 0 };
      roleGaps[p.job_role_title].employees += 1;
      roleGaps[p.job_role_title].sum += gap.overall_competency_score;
      roleGaps[p.job_role_title].crits += gap.critical_skill_gaps.length;

      gap.detailed_items.forEach((it) => {
        if (it.gap > 0) {
          missingCount[it.competency_name] = (missingCount[it.competency_name] || 0) + 1;
          if (it.is_emerging) emergingCount[it.competency_name] = (emergingCount[it.competency_name] || 0) + 1;
        }
      });

      return {
        user_id: p.user_id, employee_id: p.employee_id, name: p.name,
        department_name: p.department_name, designation: p.designation,
        job_role_title: p.job_role_title, overall_score: gap.overall_competency_score,
        critical_gaps_count: gap.critical_skill_gaps.length,
      };
    });

    return {
      total_registered_employees: profiles.length,
      avg_workforce_competency_score: profiles.length ? Number((scoreSum / profiles.length).toFixed(1)) : 0,
      total_active_recommendations: totalRecs,
      training_effectiveness: {
        completed_modules: completedMod,
        in_progress_modules: inProgMod,
        completion_rate_percent: totalMod ? Number(((completedMod / totalMod) * 100).toFixed(1)) : 0,
        recommendations_by_provider: Object.entries(providerCounts).map(([provider, count]) => ({ provider, count })),
      },
      department_competency_distribution: Object.entries(deptScores).map(([department, arr]) => ({
        department, employee_count: arr.length,
        avg_competency_score: Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1)),
      })),
      job_role_skill_gaps: Object.entries(roleGaps).map(([job_role, v]) => ({
        job_role, employees: v.employees,
        avg_score: Number((v.sum / v.employees).toFixed(1)), total_critical_gaps: v.crits,
      })),
      most_common_missing_skills: Object.entries(missingCount).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([skill, officers_with_gap]) => ({ skill, officers_with_gap })),
      emerging_skill_requirements: Object.entries(emergingCount).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([skill, officers_needing_upskilling]) => ({ skill, officers_needing_upskilling })),
      employee_directory: directory,
    };
  }

  if (cleanPath === '/api/assistant/ask' && method === 'POST') {
    const uid = body.user_id || 1;
    const q = (body.question || '').toLowerCase();
    const prof = state.profiles[uid];
    const gap = computeGapReport(state, uid);
    const recs = computeRecommendations(state, uid, gap);
    const mentioned = gap.detailed_items.find((it) => q.includes(it.competency_name.toLowerCase()));

    let answer;
    if (mentioned) {
      const mRecs = recs.filter((r) => r.related_skill.toLowerCase() === mentioned.competency_name.toLowerCase()).slice(0, 3);
      answer = `For '${mentioned.competency_name}', your current level is ${mentioned.current_level}/5 (${mentioned.current_label}) vs required ${mentioned.required_level}/5 (${mentioned.required_label}) for ${prof.job_role_title} (Gap: ${mentioned.gap}, Priority: ${mentioned.priority}).\n\n` +
        (mRecs.length ? 'Recommended modules:\n' + mRecs.map((r) => `- ${r.title} (${r.provider}, ${r.difficulty_level}, ${r.duration_hours}h)`).join('\n') : '');
    } else if (q.includes('first') || q.includes('priority') || q.includes('urgent')) {
      const top = (gap.critical_skill_gaps.length ? gap.critical_skill_gaps : gap.weak_competencies).slice(0, 3);
      answer = `Priority competencies to improve first for ${prof.job_role_title}:\n` +
        top.map((t, i) => `${i + 1}. ${t.competency_name} — Current ${t.current_level}/5 vs Required ${t.required_level}/5 (Gap ${t.gap})`).join('\n');
    } else if (q.includes('course') || q.includes('recommend') || q.includes('designation')) {
      answer = `Top courses for ${prof.designation} (${prof.job_role_title}):\n` +
        recs.slice(0, 5).map((r, i) => `${i + 1}. ${r.title} [${r.provider} | ${r.priority}] — ${r.reason}`).join('\n');
    } else {
      answer = `Skill Intelligence Summary for ${prof.name} (${prof.job_role_title}):\n- Overall Score: ${gap.overall_competency_score}%\n- Critical Gaps (${gap.critical_skill_gaps.length}): ${gap.critical_skill_gaps.slice(0, 5).map((c) => c.competency_name).join(', ') || 'None'}\n- Missing Skills (${gap.missing_skills.length}): ${gap.missing_skills.slice(0, 5).map((m) => m.competency_name).join(', ') || 'None'}\n\n${gap.narrative_summary}`;
    }
    return { answer, engine_used: 'local_analytical_engine', is_llm_generated: false, highlights: [] };
  }

  return {};
}

from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.entities import (
    Competency,
    Department,
    EmployeeProfile,
    JobRole,
    LearningProgress,
    LearningResource,
    RoleCompetency,
    User,
    UserCompetency,
)
from app.services.ai_assessment import run_ai_profile_assessment
from app.services.recommender import generate_recommendations_and_pathways
from app.services.skill_gap import compute_skill_gap_report


DEPARTMENTS_DATA = [
    ("NSSO", "National Sample Survey Office (NSSO)", "Conducts nationwide socio-economic, household, and enterprise sample surveys."),
    ("NAD", "National Accounts Division (NAD)", "Compiles GDP, GVA, macroeconomic aggregates, and Input-Output tables."),
    ("PSD", "Price Statistics Division (PSD)", "Compiles Consumer Price Index (CPI), inflation metrics, and price indices."),
    ("SSD", "Social Statistics Division (SSD)", "Tracks SDG indicators, labour, health, education, and gender statistics."),
    ("ESD", "Economic Statistics Division (ESD)", "Manages ASI, IIP, industrial, and agricultural statistical frameworks."),
    ("DIID", "Data Informatics & Innovation Division (DIID)", "Leads microdata portals, AI/ML analytics, APIs, and statistical DPI."),
    ("NSSTA", "National Statistical Systems Training Academy (NSSTA)", "Apex training academy for capacity building of statistical personnel."),
]

COMPETENCIES_DATA = [
    # 1. Statistical Competencies (10)
    ("SURVEY_DESIGN", "Survey Design", "Statistical Competencies", "Designing household and enterprise survey instruments, CAPI schedules, and pilot testing.", ["survey", "questionnaire", "capi", "nsso", "schedule", "pilot"], False),
    ("SAMPLING_TECHNIQUES", "Sampling Techniques", "Statistical Competencies", "Multi-stage stratified sampling, PPS selection, estimation weights, and variance calculation.", ["sampling", "stratified", "pps", "weights", "fsu", "ssu", "estimation"], False),
    ("NATIONAL_ACCOUNTS", "National Accounts", "Statistical Competencies", "SNA 2008 concepts, GDP/GVA compilation, institutional sector accounts, and supply-use tables.", ["gdp", "gva", "sna", "national accounts", "macroeconomic", "sut"], False),
    ("PRICE_STATISTICS", "Price Statistics", "Statistical Competencies", "CPI/WPI index construction, Laspeyres/Jevons formulas, base revision, and hedonic adjustments.", ["cpi", "wpi", "price index", "inflation", "laspeyres", "jevons"], False),
    ("LABOUR_STATISTICS", "Labour Statistics", "Statistical Competencies", "PLFS concepts, LFPR, WPR, unemployment metrics, and informal sector labour measurement.", ["plfs", "labour", "employment", "lfpr", "wpr", "workforce"], False),
    ("AGRICULTURAL_STATISTICS", "Agricultural Statistics", "Statistical Competencies", "Crop estimation surveys, land-use classification, area & yield statistics, and horticulture.", ["agriculture", "crop", "yield", "land use", "rural"], False),
    ("INDUSTRIAL_STATISTICS", "Industrial Statistics", "Statistical Competencies", "Annual Survey of Industries (ASI), Index of Industrial Production (IIP), and enterprise registers.", ["asi", "iip", "industrial", "manufacturing", "enterprise"], False),
    ("SDG_INDICATORS", "SDG Indicators", "Statistical Competencies", "Sustainable Development Goals indicator frameworks, NIF monitoring, and disaggregated reporting.", ["sdg", "sustainable development", "nif", "indicators", "monitoring"], True),
    ("METADATA_STANDARDS", "Metadata Standards", "Statistical Competencies", "SDMX, DDI metadata documentation, code lists, and statistical data exchange schemas.", ["metadata", "sdmx", "ddi", "codebook", "microdata documentation"], True),
    ("DATA_QUALITY_FRAMEWORKS", "Data Quality Frameworks", "Statistical Competencies", "UN NQAF, GSBPM, data validation rules, imputation audits, and accuracy assurance.", ["nqaf", "gsbpm", "data quality", "validation", "imputation", "audit"], False),

    # 2. Technical Competencies (13)
    ("PYTHON", "Python", "Technical Competencies", "Python programming, Pandas, NumPy, unit-level microdata processing, and automated pipelines.", ["python", "pandas", "numpy", "scripting", "data processing"], False),
    ("R_PROGRAMMING", "R Programming", "Technical Competencies", "Statistical computing in R, tidyverse, survey package estimation, and reproducible reporting.", ["r", "r programming", "rstudio", "tidyverse", "shiny"], False),
    ("SQL", "SQL", "Technical Competencies", "Relational databases, PostgreSQL queries, joins, window functions, and analytical aggregations.", ["sql", "postgresql", "mysql", "database", "queries", "cte"], False),
    ("STATA", "Stata", "Technical Competencies", "Unit-level microdata tabulation, svyset survey weighting, and econometric analysis in Stata.", ["stata", "svyset", "do-file", "tabulation"], False),
    ("SPSS", "SPSS", "Technical Competencies", "Statistical analysis, cross-tabulation, and survey dataset cleaning using IBM SPSS.", ["spss", "cross-tab", "descriptive statistics"], False),
    ("SAS", "SAS", "Technical Competencies", "Enterprise statistical programming, macro tabulation, and legacy survey validation in SAS.", ["sas", "sas macro", "enterprise analytics"], False),
    ("GIS", "GIS", "Technical Competencies", "Geospatial mapping, QGIS/ArcGIS, spatial sampling frames, and thematic choropleth analytics.", ["gis", "qgis", "geospatial", "spatial", "mapping", "shapefile"], True),
    ("DATA_VISUALIZATION", "Data Visualization", "Technical Competencies", "Executive statistical dashboards, BI tools, accessible charts, and storytelling with data.", ["visualization", "dashboard", "power bi", "tableau", "charts", "storytelling"], False),
    ("ARTIFICIAL_INTELLIGENCE", "Artificial Intelligence", "Technical Competencies", "Applied AI, NLP for automated coding (NIC/NCO), LLM assistants, and intelligent automation.", ["artificial intelligence", "ai", "nlp", "llm", "genai", "automation"], True),
    ("MACHINE_LEARNING", "Machine Learning", "Technical Competencies", "Scikit-learn, predictive imputation, anomaly detection in surveys, and model evaluation.", ["machine learning", "ml", "scikit-learn", "regression", "classification", "clustering"], True),
    ("CLOUD_COMPUTING", "Cloud Computing", "Technical Competencies", "Scalable cloud data lakes, containerization, object storage, and distributed compute.", ["cloud", "aws", "azure", "docker", "kubernetes", "data lake"], True),
    ("APIS", "APIs", "Technical Competencies", "RESTful API design, FastAPI, OpenAPI schemas, and automated statistical data dissemination.", ["api", "apis", "rest", "fastapi", "json", "openapi"], True),
    ("OPEN_DATA", "Open Data", "Technical Competencies", "FAIR open data principles, machine-readable datasets, microdata portals, and licensing.", ["open data", "fair", "microdata portal", "csv", "parquet"], True),

    # 3. Digital Governance (5)
    ("CYBERSECURITY", "Cybersecurity", "Digital Governance", "Information security hygiene, RBAC, threat mitigation, and CERT-In compliance practices.", ["cybersecurity", "security", "cert-in", "infosec", "rbac"], False),
    ("DATA_PRIVACY", "Data Privacy", "Digital Governance", "DPDP Act compliance, Statistical Disclosure Control (SDC), anonymization, and PII protection.", ["privacy", "dpdp", "anonymization", "disclosure control", "pii", "confidentiality"], True),
    ("DIGITAL_SIGNATURES", "Digital Signatures", "Digital Governance", "eSign, PKI workflows, verifiable official releases, and digital document authentication.", ["digital signature", "esign", "pki", "e-office"], False),
    ("GOVERNMENT_CLOUD", "Government Cloud", "Digital Governance", "MeghRaj GI Cloud architecture, NIC hosting norms, and sovereign data residency.", ["meghraj", "government cloud", "nic", "gi cloud", "sovereign"], True),
    ("DIGITAL_PUBLIC_INFRASTRUCTURE", "Digital Public Infrastructure", "Digital Governance", "DPI building blocks, interoperable registries, consent layers, and national statistical exchanges.", ["dpi", "digital public infrastructure", "interoperability", "india stack"], True),

    # 4. Behavioural and Managerial (6)
    ("LEADERSHIP", "Leadership", "Behavioural and Managerial", "Leading field and analytical teams, mentoring junior officers, and institutional vision.", ["leadership", "team lead", "mentoring", "supervision"], False),
    ("COMMUNICATION", "Communication", "Behavioural and Managerial", "Clear policy briefs, statistical press releases, stakeholder coordination, and presentations.", ["communication", "briefing", "presentation", "writing", "stakeholder"], False),
    ("PROJECT_MANAGEMENT", "Project Management", "Behavioural and Managerial", "Planning survey cycles, milestone tracking, vendor coordination, and resource allocation.", ["project management", "planning", "timeline", "agile", "monitoring"], False),
    ("ETHICS", "Ethics", "Behavioural and Managerial", "UN Fundamental Principles of Official Statistics, impartiality, integrity, and transparency.", ["ethics", "impartiality", "integrity", "fundamental principles"], False),
    ("DECISION_MAKING", "Decision Making", "Behavioural and Managerial", "Evidence-based administrative judgement, risk trade-offs, and timely escalation.", ["decision making", "analytical judgement", "problem solving"], False),
    ("CHANGE_MANAGEMENT", "Change Management", "Behavioural and Managerial", "Driving digital modernization (CAPI, AI workflows) and cultural adoption in government offices.", ["change management", "digital transformation", "adoption", "modernization"], False),
]

JOB_ROLES_DATA = [
    (
        "STAT_OFFICER",
        "Statistical Officer",
        "Group B Gazetted",
        "Core analytical and survey execution officer responsible for data processing, validation, and statistical reporting.",
        {
            "SURVEY_DESIGN": (4, 1.5),
            "SAMPLING_TECHNIQUES": (4, 1.5),
            "DATA_QUALITY_FRAMEWORKS": (3, 1.3),
            "SDG_INDICATORS": (3, 1.1),
            "METADATA_STANDARDS": (3, 1.1),
            "PRICE_STATISTICS": (3, 1.0),
            "PYTHON": (4, 1.6),
            "SQL": (3, 1.5),
            "R_PROGRAMMING": (3, 1.1),
            "STATA": (3, 1.0),
            "DATA_VISUALIZATION": (3, 1.3),
            "MACHINE_LEARNING": (3, 1.4),
            "DATA_PRIVACY": (3, 1.3),
            "DIGITAL_PUBLIC_INFRASTRUCTURE": (2, 1.0),
            "CYBERSECURITY": (2, 1.0),
            "COMMUNICATION": (3, 1.2),
            "PROJECT_MANAGEMENT": (3, 1.1),
            "ETHICS": (4, 1.4),
        },
    ),
    (
        "SR_STAT_OFFICER",
        "Senior Statistical Officer",
        "Group B / Senior Analyst",
        "Leads regional/divisional statistical teams, validates complex aggregates, and supervises survey methodology.",
        {
            "SURVEY_DESIGN": (5, 1.6),
            "SAMPLING_TECHNIQUES": (5, 1.6),
            "NATIONAL_ACCOUNTS": (4, 1.4),
            "DATA_QUALITY_FRAMEWORKS": (4, 1.5),
            "METADATA_STANDARDS": (4, 1.2),
            "PYTHON": (4, 1.4),
            "R_PROGRAMMING": (4, 1.2),
            "SQL": (4, 1.4),
            "DATA_VISUALIZATION": (4, 1.3),
            "MACHINE_LEARNING": (3, 1.2),
            "DATA_PRIVACY": (4, 1.4),
            "LEADERSHIP": (4, 1.5),
            "PROJECT_MANAGEMENT": (4, 1.4),
            "COMMUNICATION": (4, 1.3),
            "ETHICS": (5, 1.5),
            "DECISION_MAKING": (4, 1.4),
        },
    ),
    (
        "JR_STAT_OFFICER",
        "Junior Statistical Officer",
        "Group B Non-Gazetted",
        "Executes field scrutiny, primary data cleaning, price collection, and initial statistical tabulations.",
        {
            "SURVEY_DESIGN": (3, 1.4),
            "SAMPLING_TECHNIQUES": (3, 1.4),
            "PRICE_STATISTICS": (3, 1.3),
            "DATA_QUALITY_FRAMEWORKS": (3, 1.3),
            "PYTHON": (2, 1.2),
            "SQL": (2, 1.2),
            "STATA": (3, 1.2),
            "DATA_VISUALIZATION": (2, 1.1),
            "CYBERSECURITY": (2, 1.0),
            "DATA_PRIVACY": (3, 1.2),
            "DIGITAL_SIGNATURES": (2, 1.0),
            "COMMUNICATION": (3, 1.1),
            "ETHICS": (4, 1.5),
        },
    ),
    (
        "DATA_SCIENTIST_STATS",
        "Data Scientist (Official Statistics)",
        "DIID Specialist",
        "Builds automated ML/NLP pipelines, statistical APIs, open data platforms, and modern cloud analytics.",
        {
            "SAMPLING_TECHNIQUES": (3, 1.2),
            "DATA_QUALITY_FRAMEWORKS": (4, 1.3),
            "METADATA_STANDARDS": (4, 1.3),
            "PYTHON": (5, 1.8),
            "SQL": (4, 1.6),
            "MACHINE_LEARNING": (5, 1.8),
            "ARTIFICIAL_INTELLIGENCE": (4, 1.6),
            "DATA_VISUALIZATION": (4, 1.3),
            "CLOUD_COMPUTING": (4, 1.4),
            "APIS": (4, 1.5),
            "OPEN_DATA": (4, 1.4),
            "GIS": (3, 1.1),
            "DATA_PRIVACY": (4, 1.5),
            "GOVERNMENT_CLOUD": (3, 1.2),
            "DIGITAL_PUBLIC_INFRASTRUCTURE": (4, 1.3),
            "CYBERSECURITY": (3, 1.3),
            "ETHICS": (4, 1.3),
        },
    ),
    (
        "ASST_DIRECTOR_ISS",
        "Assistant Director (ISS)",
        "Group A (ISS)",
        "Indian Statistical Service officer overseeing national statistical programmes, policy advisory, and digital reform.",
        {
            "SURVEY_DESIGN": (4, 1.4),
            "SAMPLING_TECHNIQUES": (4, 1.4),
            "NATIONAL_ACCOUNTS": (4, 1.5),
            "PRICE_STATISTICS": (4, 1.3),
            "SDG_INDICATORS": (4, 1.4),
            "DATA_QUALITY_FRAMEWORKS": (4, 1.4),
            "PYTHON": (3, 1.2),
            "DATA_VISUALIZATION": (4, 1.3),
            "OPEN_DATA": (4, 1.3),
            "DATA_PRIVACY": (4, 1.4),
            "DIGITAL_PUBLIC_INFRASTRUCTURE": (4, 1.3),
            "LEADERSHIP": (5, 1.7),
            "DECISION_MAKING": (5, 1.7),
            "CHANGE_MANAGEMENT": (4, 1.5),
            "PROJECT_MANAGEMENT": (4, 1.4),
            "COMMUNICATION": (5, 1.5),
            "ETHICS": (5, 1.6),
        },
    ),
]

# Clearly labelled sample catalogue courses (until live iGOT / NSSTA APIs are integrated)
SAMPLE_COURSES = [
    # Python Pathway (matches prompt's sequential example!)
    ("PY-01", "Python Fundamentals", "iGOT Karmayogi", "Python", "Beginner", 1, 1, 6.0, "Core Python syntax, data structures, loops, functions, and file handling for public officers.", "Write clean Python scripts to automate routine tabular checks.", "https://igotkarmayogi.gov.in/#sample-py-01", ["python", "beginner", "fundamentals"]),
    ("PY-02", "Python for Data Analysis", "NSSTA TPAC", "Python", "Beginner", 2, 2, 8.0, "Handling government CSV/Excel survey exports, data types, and cleaning workflows in Python.", "Clean and transform raw administrative & survey datasets.", "https://nssta.mospi.gov.in/#sample-py-02", ["python", "data analysis", "cleaning"]),
    ("PY-03", "Pandas and NumPy", "Internal Learning", "Python", "Intermediate", 3, 3, 10.0, "Vectorized array math, DataFrame merges, groupby aggregations, and survey multiplier weighting.", "Process multi-million-row NSS microdata efficiently.", "https://internal-lms.mospi.local/#sample-py-03", ["python", "pandas", "numpy", "microdata"]),
    ("PY-04", "Statistical Analysis using Python", "NSSTA TPAC", "Python", "Intermediate", 4, 4, 12.0, "SciPy/Statsmodels hypothesis testing, weighted survey estimation, and time-series diagnostics.", "Conduct reproducible statistical inference in Python.", "https://nssta.mospi.gov.in/#sample-py-04", ["python", "statistics", "scipy", "estimation"]),
    ("PY-05", "Advanced Data Analytics", "iGOT Karmayogi", "Python", "Advanced", 5, 5, 14.0, "High-performance Parquet/Polars pipelines, automated QA reports, and production analytics.", "Architect scalable statistical computation pipelines.", "https://igotkarmayogi.gov.in/#sample-py-05", ["python", "advanced", "analytics"]),

    # SQL Pathway
    ("SQL-01", "Relational Databases & SQL Basics", "iGOT Karmayogi", "SQL", "Beginner", 1, 1, 5.0, "Tables, primary/foreign keys, SELECT, WHERE, and basic aggregations for official records.", "Query structured statistical tables confidently.", "https://igotkarmayogi.gov.in/#sample-sql-01", ["sql", "database", "basics"]),
    ("SQL-02", "Analytical SQL for Survey Microdata", "Internal Learning", "SQL", "Intermediate", 3, 2, 8.0, "Joins, CTEs, window functions (RANK, OVER), and PostgreSQL indexing on large survey tables.", "Build state/district analytical views in PostgreSQL.", "https://internal-lms.mospi.local/#sample-sql-02", ["sql", "postgresql", "window functions"]),
    ("SQL-03", "Enterprise Data Warehousing & pgvector", "NSSTA TPAC", "SQL", "Advanced", 4, 3, 10.0, "Query optimization, partitioning, and semantic vector search in PostgreSQL.", "Design high-speed statistical data warehouses.", "https://nssta.mospi.gov.in/#sample-sql-03", ["sql", "warehouse", "pgvector"]),

    # Machine Learning & AI Pathways
    ("ML-01", "Foundations of Machine Learning for Public Policy", "iGOT Karmayogi", "Machine Learning", "Beginner", 1, 1, 6.0, "Supervised vs unsupervised learning concepts, bias-variance, and government use cases.", "Identify appropriate ML tasks for official statistics.", "https://igotkarmayogi.gov.in/#sample-ml-01", ["machine learning", "foundations", "public policy"]),
    ("ML-02", "Applied Machine Learning with Scikit-learn", "NSSTA TPAC", "Machine Learning", "Intermediate", 3, 2, 12.0, "Regression, classification, cross-validation, predictive imputation, and anomaly detection.", "Build validated ML imputation & outlier-detection models.", "https://nssta.mospi.gov.in/#sample-ml-02", ["machine learning", "scikit-learn", "imputation"]),
    ("ML-03", "MLOps & Model Governance in Official Statistics", "Internal Learning", "Machine Learning", "Advanced", 4, 3, 10.0, "Explainable ML, drift monitoring, and reproducible model auditing for official releases.", "Deploy transparent and auditable ML workflows.", "https://internal-lms.mospi.local/#sample-ml-03", ["machine learning", "explainability", "governance"]),
    ("AI-01", "Generative AI & NLP in Government Operations", "iGOT Karmayogi", "Artificial Intelligence", "Beginner", 2, 1, 5.0, "NLP fundamentals, automated NIC/NCO text classification, and responsible AI guidelines.", "Apply NLP safely for occupational and industry coding.", "https://igotkarmayogi.gov.in/#sample-ai-01", ["ai", "nlp", "nic", "nco"]),
    ("AI-02", "Building Semantic Search & RAG Assistants", "Internal Learning", "Artificial Intelligence", "Intermediate", 3, 2, 9.0, "Sentence embeddings, vector similarity, and grounded LLM assistants for metadata portals.", "Design grounded AI assistants without hallucinations.", "https://internal-lms.mospi.local/#sample-ai-02", ["ai", "embeddings", "llm", "rag"]),

    # Survey Design & Sampling
    ("SD-01", "Principles of Official Survey Design & CAPI", "NSSTA TPAC", "Survey Design", "Intermediate", 3, 1, 10.0, "Schedule drafting, cognitive testing, CAPI validation rules, and non-response control.", "Design low-bias digital survey instruments.", "https://nssta.mospi.gov.in/#sample-sd-01", ["survey design", "capi", "questionnaire"]),
    ("SD-02", "Advanced Multi-Mode Survey Architecture", "NSSTA TPAC", "Survey Design", "Advanced", 5, 2, 12.0, "Integrating administrative registers with sample surveys and adaptive field protocols.", "Lead national-level multi-mode survey modernization.", "https://nssta.mospi.gov.in/#sample-sd-02", ["survey design", "administrative data", "advanced"]),
    ("ST-01", "Applied Sampling Techniques & Multiplier Estimation", "NSSTA TPAC", "Sampling Techniques", "Intermediate", 3, 1, 12.0, "Stratified multi-stage PPS sampling, sample size determination, and NSS multiplier weights.", "Compute unbiased estimates and standard errors.", "https://nssta.mospi.gov.in/#sample-st-01", ["sampling", "pps", "weights", "nsso"]),
    ("ST-02", "Small Area Estimation & Variance Replication", "NSSTA TPAC", "Sampling Techniques", "Advanced", 5, 2, 14.0, "Bootstrap/jackknife variance, Fay-Herriot SAE models for district-level indicators.", "Produce reliable sub-state disaggregated estimates.", "https://nssta.mospi.gov.in/#sample-st-02", ["sampling", "sae", "variance"]),

    # National Accounts, Price, Labour, Agri, Industrial, SDG, Metadata, Quality
    ("NA-01", "System of National Accounts (SNA 2008) & GDP Compilation", "NSSTA TPAC", "National Accounts", "Intermediate", 3, 1, 14.0, "Production, income, and expenditure approaches, GVA, and Supply-Use Tables.", "Compile and reconcile macroeconomic GVA/GDP tables.", "https://nssta.mospi.gov.in/#sample-na-01", ["national accounts", "gdp", "gva", "sna"]),
    ("NA-02", "Quarterly GDP Benchmarking & Chain Linking", "NSSTA TPAC", "National Accounts", "Advanced", 4, 2, 10.0, "Denton benchmarking, seasonal adjustment, and constant-price deflators.", "Execute quarterly national accounts revisions.", "https://nssta.mospi.gov.in/#sample-na-02", ["national accounts", "quarterly gdp", "benchmarking"]),
    ("PS-01", "Price Index Methodology: CPI & WPI Compilation", "NSSTA TPAC", "Price Statistics", "Intermediate", 3, 1, 10.0, "Basket weighting, Jevons elementary indices, Laspeyres aggregation, and imputation.", "Compile monthly CPI releases accurately.", "https://nssta.mospi.gov.in/#sample-ps-01", ["price statistics", "cpi", "wpi"]),
    ("LS-01", "PLFS Labour Market Indicators & Measurement", "NSSTA TPAC", "Labour Statistics", "Intermediate", 3, 1, 8.0, "Usual Status vs CWS concepts, LFPR, WPR, and gig/informal employment metrics.", "Analyze national employment trends from PLFS.", "https://nssta.mospi.gov.in/#sample-ls-01", ["labour", "plfs", "employment"]),
    ("AG-01", "Crop Estimation & Agricultural Statistics Systems", "NSSTA TPAC", "Agricultural Statistics", "Intermediate", 3, 1, 8.0, "CCE yield estimation, remote sensing integration, and land utilization returns.", "Validate state and national agricultural output data.", "https://nssta.mospi.gov.in/#sample-ag-01", ["agriculture", "crop estimation", "yield"]),
    ("IN-01", "ASI & IIP Industrial Statistics Framework", "NSSTA TPAC", "Industrial Statistics", "Intermediate", 3, 1, 8.0, "Factory frame maintenance, NIC classification, and IIP weighting.", "Produce reliable industrial production indicators.", "https://nssta.mospi.gov.in/#sample-in-01", ["industrial", "asi", "iip"]),
    ("SDG-01", "SDG National Indicator Framework (NIF) & Monitoring", "iGOT Karmayogi", "SDG Indicators", "Intermediate", 3, 1, 6.0, "Global & national SDG metadata, disaggregation, and inter-ministerial reporting.", "Align departmental datasets with SDG NIF targets.", "https://igotkarmayogi.gov.in/#sample-sdg-01", ["sdg", "nif", "indicators"]),
    ("MD-01", "SDMX & DDI Statistical Metadata Standards", "Internal Learning", "Metadata Standards", "Intermediate", 3, 1, 7.0, "Data Structure Definitions (DSDs), DDI codebooks, and microdata cataloguing.", "Standardize survey metadata for automated exchange.", "https://internal-lms.mospi.local/#sample-md-01", ["metadata", "sdmx", "ddi"]),
    ("DQ-01", "UN NQAF & GSBPM Data Quality Assurance", "iGOT Karmayogi", "Data Quality Frameworks", "Intermediate", 3, 1, 6.0, "Quality dimensions, GSBPM phase gates, and automated validation rules.", "Implement end-to-end quality audits across survey phases.", "https://igotkarmayogi.gov.in/#sample-dq-01", ["data quality", "nqaf", "gsbpm"]),

    # Other Technical
    ("R-01", "R Programming & Survey Package Analytics", "NSSTA TPAC", "R Programming", "Intermediate", 3, 1, 10.0, "Tidyverse workflows, complex survey variance with R survey package, and RMarkdown.", "Analyze complex survey designs reproducibly in R.", "https://nssta.mospi.gov.in/#sample-r-01", ["r", "tidyverse", "survey package"]),
    ("STATA-01", "Stata for NSS Unit-Level Microdata", "NSSTA TPAC", "Stata", "Intermediate", 3, 1, 8.0, "Importing fixed-width/ASCII microdata, svyset declarations, and do-file automation.", "Generate weighted NSS tables using Stata.", "https://nssta.mospi.gov.in/#sample-stata-01", ["stata", "microdata", "svyset"]),
    ("SPSS-01", "Statistical Analysis & Reporting with SPSS", "Internal Learning", "SPSS", "Beginner", 2, 1, 6.0, "Data cleaning, descriptive statistics, ANOVA, and cross-tabulations in SPSS.", "Perform standard statistical tests in SPSS.", "https://internal-lms.mospi.local/#sample-spss-01", ["spss", "statistics"]),
    ("SAS-01", "SAS Programming for Large Statistical Registers", "Internal Learning", "SAS", "Intermediate", 3, 1, 9.0, "DATA step processing, PROC SQL, and macro automation for enterprise registers.", "Maintain legacy SAS validation scripts.", "https://internal-lms.mospi.local/#sample-sas-01", ["sas", "proc sql"]),
    ("GIS-01", "QGIS & Spatial Analytics for Official Statistics", "NSSTA TPAC", "GIS", "Intermediate", 3, 1, 9.0, "Urban/rural frame mapping, choropleth dashboards, and spatial joins in QGIS.", "Create district and ward-level geospatial statistical maps.", "https://nssta.mospi.gov.in/#sample-gis-01", ["gis", "qgis", "spatial"]),
    ("DV-01", "Data Visualization & Executive Dashboards", "iGOT Karmayogi", "Data Visualization", "Beginner", 2, 1, 5.0, "Chart selection grammar, color accessibility, and clear narrative design.", "Communicate official statistics clearly to policymakers.", "https://igotkarmayogi.gov.in/#sample-dv-01", ["visualization", "charts", "dashboards"]),
    ("DV-02", "Interactive Statistical BI & Storytelling", "Internal Learning", "Data Visualization", "Intermediate", 3, 2, 8.0, "Designing drill-down dashboards and interactive indicators for public portals.", "Build multi-dimensional analytical dashboards.", "https://internal-lms.mospi.local/#sample-dv-02", ["visualization", "bi", "storytelling"]),
    ("CC-01", "Cloud Computing & Containerized Data Pipelines", "Internal Learning", "Cloud Computing", "Intermediate", 3, 1, 8.0, "Docker containers, object storage, and scalable ETL architectures.", "Deploy reproducible statistical analytics services.", "https://internal-lms.mospi.local/#sample-cc-01", ["cloud", "docker", "etl"]),
    ("API-01", "RESTful APIs & FastAPI for Statistical Dissemination", "Internal Learning", "APIs", "Intermediate", 3, 1, 8.0, "Designing JSON/SDMX REST APIs, Pydantic validation, and OpenAPI docs.", "Publish machine-readable statistical APIs.", "https://internal-lms.mospi.local/#sample-api-01", ["api", "fastapi", "rest"]),
    ("OD-01", "Open Data Standards & Microdata Portals", "iGOT Karmayogi", "Open Data", "Intermediate", 3, 1, 5.0, "FAIR data principles, open licenses, and microdata dissemination standards.", "Publish compliant open statistical datasets.", "https://igotkarmayogi.gov.in/#sample-od-01", ["open data", "fair", "portal"]),

    # Digital Governance
    ("CYB-01", "Cybersecurity Hygiene for Government Officers", "iGOT Karmayogi", "Cybersecurity", "Beginner", 2, 1, 4.0, "Endpoint security, phishing defense, RBAC, and incident escalation norms.", "Follow government cybersecurity best practices.", "https://igotkarmayogi.gov.in/#sample-cyb-01", ["cybersecurity", "igot", "hygiene"]),
    ("DP-01", "DPDP Act & Statistical Disclosure Control (SDC)", "NSSTA TPAC", "Data Privacy", "Intermediate", 3, 1, 7.0, "Microdata anonymization, k-anonymity, cell suppression, and DPDP compliance.", "Protect respondent confidentiality in public microdata.", "https://nssta.mospi.gov.in/#sample-dp-01", ["data privacy", "dpdp", "sdc", "anonymization"]),
    ("DS-01", "eOffice, PKI & Digital Signatures Workflow", "iGOT Karmayogi", "Digital Signatures", "Beginner", 2, 1, 3.0, "Digital Signature Certificates, eSign workflows, and paperless file movement.", "Authenticate official releases digitally.", "https://igotkarmayogi.gov.in/#sample-ds-01", ["digital signatures", "esign", "eoffice"]),
    ("GC-01", "MeghRaj Government Cloud & Sovereign Hosting", "iGOT Karmayogi", "Government Cloud", "Intermediate", 3, 1, 5.0, "NIC MeghRaj cloud services, compliance, and deployment architecture.", "Plan compliant government cloud hosting.", "https://igotkarmayogi.gov.in/#sample-gc-01", ["meghraj", "government cloud", "nic"]),
    ("DPI-01", "Digital Public Infrastructure & Data Exchanges", "iGOT Karmayogi", "Digital Public Infrastructure", "Intermediate", 3, 1, 5.0, "India Stack principles, interoperable registries, and consent-driven data sharing.", "Leverage DPI architecture for statistical integration.", "https://igotkarmayogi.gov.in/#sample-dpi-01", ["dpi", "india stack", "interoperability"]),

    # Behavioural & Managerial
    ("LD-01", "Public Sector Leadership & Team Mentoring", "iGOT Karmayogi", "Leadership", "Intermediate", 3, 1, 6.0, "Leading multidisciplinary statistical teams, delegation, and constructive feedback.", "Lead survey and analytics teams effectively.", "https://igotkarmayogi.gov.in/#sample-ld-01", ["leadership", "mentoring"]),
    ("CM-01", "Statistical Communication & Policy Briefing", "iGOT Karmayogi", "Communication", "Intermediate", 3, 1, 5.0, "Translating complex statistical findings into concise executive briefs.", "Present findings clearly to senior leadership.", "https://igotkarmayogi.gov.in/#sample-cm-01", ["communication", "policy brief"]),
    ("PM-01", "Project Management for National Survey Cycles", "NSSTA TPAC", "Project Management", "Intermediate", 3, 1, 7.0, "Milestone scheduling, field monitoring, and risk mitigation for surveys.", "Deliver statistical projects on schedule.", "https://nssta.mospi.gov.in/#sample-pm-01", ["project management", "survey cycle"]),
    ("ET-01", "Ethics & UN Fundamental Principles of Official Statistics", "iGOT Karmayogi", "Ethics", "Intermediate", 4, 1, 4.0, "Professional independence, objectivity, confidentiality, and public trust.", "Uphold ethical standards in official releases.", "https://igotkarmayogi.gov.in/#sample-et-01", ["ethics", "official statistics"]),
    ("DM-01", "Evidence-Based Administrative Decision Making", "iGOT Karmayogi", "Decision Making", "Intermediate", 3, 1, 5.0, "Structured decision frameworks under uncertainty and data constraints.", "Make sound, defensible administrative decisions.", "https://igotkarmayogi.gov.in/#sample-dm-01", ["decision making", "evidence"]),
    ("CH-01", "Managing Digital Change in Statistical Offices", "iGOT Karmayogi", "Change Management", "Intermediate", 3, 1, 5.0, "Driving adoption of CAPI, Python automation, and open data workflows.", "Lead smooth organizational transitions.", "https://igotkarmayogi.gov.in/#sample-ch-01", ["change management", "modernization"]),
]


def seed_database(db: Session) -> None:
    if db.query(Competency).count() > 0:
        return

    # 1. Departments
    dept_by_name = {}
    for code, name, desc in DEPARTMENTS_DATA:
        d = Department(code=code, name=name, description=desc)
        db.add(d)
        db.flush()
        dept_by_name[name] = d

    # 2. Competencies (all 34)
    comp_by_code = {}
    for code, name, category, desc, keywords, is_emerging in COMPETENCIES_DATA:
        c = Competency(
            code=code,
            name=name,
            category=category,
            description=desc,
            keywords=keywords,
            is_emerging=is_emerging,
        )
        db.add(c)
        db.flush()
        comp_by_code[code] = c

    # 3. Job Roles & RoleCompetencies
    role_by_title = {}
    for code, title, grade, desc, reqs in JOB_ROLES_DATA:
        jr = JobRole(code=code, title=title, grade=grade, description=desc)
        db.add(jr)
        db.flush()
        role_by_title[title] = jr
        for comp_code, (req_lvl, weight) in reqs.items():
            comp = comp_by_code[comp_code]
            db.add(
                RoleCompetency(
                    job_role_id=jr.id,
                    competency_id=comp.id,
                    required_level=req_lvl,
                    priority_weight=weight,
                )
            )

    # 4. Learning Resources (Sample Catalogue)
    res_by_code = {}
    for code, title, provider, related_skill, diff, target_lvl, seq, hours, desc, outcome, url, tags in SAMPLE_COURSES:
        matched_comp = next((c for c in comp_by_code.values() if c.name.lower() == related_skill.lower()), None)
        r = LearningResource(
            code=code,
            title=title,
            provider=provider,
            is_sample_catalogue=True,
            competency_id=matched_comp.id if matched_comp else None,
            related_skill=related_skill,
            difficulty_level=diff,
            target_level=target_lvl,
            sequence_order=seq,
            duration_hours=hours,
            description=desc,
            expected_outcome=outcome,
            course_url=url,
            tags=tags,
        )
        db.add(r)
        db.flush()
        res_by_code[code] = r

    # 5. Demo Users & Rich Profiles
    demo_users_spec = [
        {
            "email": "learner@mospi.gov.in",
            "password": "Learner@123",
            "full_name": "Piyush Yadav",
            "role": "Learner",
            "emp_id": "MOSPI-SO-2024-014",
            "dept": "National Sample Survey Office (NSSO)",
            "designation": "Statistical Officer",
            "job_role": "Statistical Officer",
            "assignment": "Unit-level validation and tabulation for PLFS & Household Consumption Expenditure Survey using CAPI schedules.",
            "qualification": "M.Sc. in Statistics, University of Delhi; Post-Graduate Certificate in Official Statistics",
            "exp_years": 3.5,
            "exp_summary": "3.5 years supervising NSSO field scrutiny, sampling frame checks, basic SQL queries, and introductory Python scripts for CSV validation.",
            "prev_training": "NSSTA Induction Training on Sampling; iGOT Karmayogi Ethics in Public Service",
            "tech_skills": ["Python", "SQL", "Stata", "Data Visualization"],
            "stat_skills": ["Survey Design", "Sampling Techniques", "Data Quality Frameworks", "Labour Statistics"],
            "beh_skills": ["Communication", "Ethics", "Project Management"],
            "goals": "Transition into automated Python analytics, master Machine Learning for survey imputation, and strengthen SQL warehousing.",
            "verified_overrides": {"SURVEY_DESIGN": 3, "SAMPLING_TECHNIQUES": 3, "ETHICS": 4, "PYTHON": 2, "SQL": 1, "MACHINE_LEARNING": 0},
            "completed_codes": ["PY-01", "ET-01"],
            "in_progress_codes": ["PY-02"],
        },
        {
            "email": "priya.nair@mospi.gov.in",
            "password": "Learner@123",
            "full_name": "Priya Nair",
            "role": "Learner",
            "emp_id": "MOSPI-DS-2023-007",
            "dept": "Data Informatics & Innovation Division (DIID)",
            "designation": "Data Scientist",
            "job_role": "Data Scientist (Official Statistics)",
            "assignment": "Building automated NIC/NCO text classification APIs and open microdata dissemination services.",
            "qualification": "M.Tech in Data Science & Engineering",
            "exp_years": 4.5,
            "exp_summary": "Developed Python FastAPI services, PostgreSQL pipelines, and scikit-learn NLP classifiers for administrative records.",
            "prev_training": "Applied Machine Learning with Scikit-learn; DPDP Act Workshop",
            "tech_skills": ["Python", "SQL", "Machine Learning", "APIs", "Artificial Intelligence"],
            "stat_skills": ["Data Quality Frameworks", "Metadata Standards"],
            "beh_skills": ["Communication", "Ethics"],
            "goals": "Master MeghRaj Government Cloud, FAIR Open Data standards, and Statistical Disclosure Control.",
            "verified_overrides": {"PYTHON": 4, "SQL": 4, "MACHINE_LEARNING": 4, "APIS": 3},
            "completed_codes": ["ML-01", "API-01"],
            "in_progress_codes": ["DP-01"],
        },
        {
            "email": "rajesh.verma@mospi.gov.in",
            "password": "Learner@123",
            "full_name": "Rajesh Verma",
            "role": "Learner",
            "emp_id": "MOSPI-JSO-2025-042",
            "dept": "Price Statistics Division (PSD)",
            "designation": "Junior Statistical Officer",
            "job_role": "Junior Statistical Officer",
            "assignment": "Monthly retail price verification, CPI market basket checks, and Stata tabulation.",
            "qualification": "B.Sc. (Hons) Statistics",
            "exp_years": 1.8,
            "exp_summary": "1.8 years in state CPI field price collection and preliminary data validation.",
            "prev_training": "NSSTA Foundation Course for JSO",
            "tech_skills": ["Stata", "Data Visualization"],
            "stat_skills": ["Price Statistics", "Survey Design", "Data Quality Frameworks"],
            "beh_skills": ["Ethics", "Communication"],
            "goals": "Learn Python and SQL to automate CPI outlier detection and improve sampling skills.",
            "verified_overrides": {"PRICE_STATISTICS": 3, "ETHICS": 3},
            "completed_codes": ["CYB-01"],
            "in_progress_codes": ["PY-01"],
        },
        {
            "email": "meera.iyer@mospi.gov.in",
            "password": "Learner@123",
            "full_name": "Meera Iyer",
            "role": "Learner",
            "emp_id": "MOSPI-SSO-2019-011",
            "dept": "National Accounts Division (NAD)",
            "designation": "Senior Statistical Officer",
            "job_role": "Senior Statistical Officer",
            "assignment": "Compiling quarterly GVA estimates, Supply-Use Table reconciliation, and leading a 12-member analytical unit.",
            "qualification": "M.Stat, Indian Statistical Institute (ISI)",
            "exp_years": 9.0,
            "exp_summary": "9 years in macroeconomic compilation, R & Stata estimation, NQAF audits, and supervising survey teams.",
            "prev_training": "NSSTA National Accounts Advanced Workshop; iGOT Leadership Track",
            "tech_skills": ["R Programming", "Stata", "SQL", "Data Visualization"],
            "stat_skills": ["National Accounts", "Survey Design", "Sampling Techniques", "Data Quality Frameworks"],
            "beh_skills": ["Leadership", "Project Management", "Decision Making", "Ethics"],
            "goals": "Adopt Python & Machine Learning for macroeconomic nowcasting and lead digital change.",
            "verified_overrides": {"NATIONAL_ACCOUNTS": 4, "SAMPLING_TECHNIQUES": 4, "LEADERSHIP": 4, "ETHICS": 5},
            "completed_codes": ["NA-01", "DQ-01"],
            "in_progress_codes": ["PY-03"],
        },
        {
            "email": "trainer@nssta.gov.in",
            "password": "Trainer@123",
            "full_name": "Ankit Singh",
            "role": "Trainer",
            "emp_id": "NSSTA-FAC-2018-003",
            "dept": "National Statistical Systems Training Academy (NSSTA)",
            "designation": "Joint Director & Faculty",
            "job_role": "Assistant Director (ISS)",
            "assignment": "Designing TPAC training curricula, mentoring ISS/SSS cohorts, and verifying officer competencies.",
            "qualification": "Ph.D. in Statistics, Indian Statistical Service (ISS)",
            "exp_years": 12.0,
            "exp_summary": "12 years designing official statistics capacity-building programmes across sampling, national accounts, and Python/R.",
            "prev_training": "UNSIAP Training of Trainers; iGOT Change Management",
            "tech_skills": ["Python", "R Programming", "SQL", "Data Visualization"],
            "stat_skills": ["Survey Design", "Sampling Techniques", "National Accounts", "SDG Indicators", "Data Quality Frameworks"],
            "beh_skills": ["Leadership", "Communication", "Ethics", "Change Management"],
            "goals": "Align NSSTA TPAC modules with AI-driven skill gap analytics across MoSPI divisions.",
            "verified_overrides": {"SURVEY_DESIGN": 5, "SAMPLING_TECHNIQUES": 5, "LEADERSHIP": 5, "ETHICS": 5},
            "completed_codes": ["ET-01", "CH-01"],
            "in_progress_codes": [],
        },
        {
            "email": "admin@mospi.gov.in",
            "password": "Admin@123",
            "full_name": "Sudarshan Sharma",
            "role": "Administrator",
            "emp_id": "MOSPI-ADM-2016-001",
            "dept": "Data Informatics & Innovation Division (DIID)",
            "designation": "Director (Capacity & Digital Transformation)",
            "job_role": "Assistant Director (ISS)",
            "assignment": "Overseeing MoSPI workforce competency strategy, role frameworks, and iGOT/NSSTA training governance.",
            "qualification": "M.Stat (ISI), Indian Statistical Service (ISS)",
            "exp_years": 14.0,
            "exp_summary": "14 years in national statistical infrastructure, open data portals, governance, and workforce capacity planning.",
            "prev_training": "Digital Public Infrastructure Executive Program; Cybersecurity Governance",
            "tech_skills": ["Python", "SQL", "Open Data", "APIs", "Data Visualization"],
            "stat_skills": ["National Accounts", "SDG Indicators", "Data Quality Frameworks"],
            "beh_skills": ["Leadership", "Decision Making", "Change Management", "Ethics", "Project Management"],
            "goals": "Close emerging AI, Data Privacy, and Digital Governance gaps across all statistical cadres.",
            "verified_overrides": {"LEADERSHIP": 5, "DECISION_MAKING": 5, "ETHICS": 5, "OPEN_DATA": 4, "DATA_PRIVACY": 4},
            "completed_codes": ["DPI-01", "ET-01"],
            "in_progress_codes": [],
        },
    ]

    created_users = []
    for spec in demo_users_spec:
        u = User(
            email=spec["email"],
            full_name=spec["full_name"],
            hashed_password=hash_password(spec["password"]),
            role=spec["role"],
            is_active=True,
        )
        db.add(u)
        db.flush()

        dept = dept_by_name[spec["dept"]]
        jr = role_by_title[spec["job_role"]]
        profile = EmployeeProfile(
            user_id=u.id,
            employee_id=spec["emp_id"],
            name=spec["full_name"],
            email=spec["email"],
            department_id=dept.id,
            department_name=dept.name,
            designation=spec["designation"],
            job_role_id=jr.id,
            job_role_title=jr.title,
            current_assignment=spec["assignment"],
            educational_qualification=spec["qualification"],
            work_experience_years=spec["exp_years"],
            work_experience_summary=spec["exp_summary"],
            previous_training=spec["prev_training"],
            existing_technical_skills=spec["tech_skills"],
            statistical_skills=spec["stat_skills"],
            behavioural_skills=spec["beh_skills"],
            career_goals=spec["goals"],
        )
        db.add(profile)
        db.flush()

        for c_code in spec["completed_codes"]:
            res = res_by_code.get(c_code)
            if res:
                db.add(
                    LearningProgress(
                        user_id=u.id,
                        resource_id=res.id,
                        status="completed",
                        progress_percent=100,
                        notes="Completed sample training module.",
                        completed_at=datetime.now(timezone.utc),
                    )
                )
        for c_code in spec["in_progress_codes"]:
            res = res_by_code.get(c_code)
            if res:
                db.add(
                    LearningProgress(
                        user_id=u.id,
                        resource_id=res.id,
                        status="in_progress",
                        progress_percent=45,
                        notes="Currently enrolled in module.",
                    )
                )

        db.commit()
        created_users.append((u, spec["verified_overrides"]))

    # Run real AI assessment, skill gap, and recommendation engines for each seeded user
    for u, overrides in created_users:
        run_ai_profile_assessment(db, u)
        for comp_code, lvl in overrides.items():
            comp = comp_by_code.get(comp_code)
            if not comp:
                continue
            uc = (
                db.query(UserCompetency)
                .filter(UserCompetency.user_id == u.id, UserCompetency.competency_id == comp.id)
                .first()
            )
            if uc:
                uc.verified_level = lvl
                uc.current_level = lvl
                uc.source_type = "assessment_verified"
                uc.confidence_score = 0.94
                uc.explanation = (
                    f"Assessment-verified Level {lvl} from NSSTA/MoSPI baseline evaluation. "
                    f"(AI profile inference independently suggested Level {uc.ai_inferred_level or 0}.)"
                )
        db.commit()
        compute_skill_gap_report(db, u)
        generate_recommendations_and_pathways(db, u)

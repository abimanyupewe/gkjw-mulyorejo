# TESTING STRATEGY & TEST PLAN

## GKJW Jemaat Mulyorejo Website & Church Management System

**Document Version:** 0.1  
**Document Status:** Draft  
**Document Owner:** QA & Development Team  
**Project:** GKJW Jemaat Mulyorejo Website & Church Management System  
**Approval Status:** Pending Approval

---

# 1\. Introduction

## 1.1 Purpose

Testing Strategy & Test Plan merupakan dokumentasi yang menetapkan pendekatan, standar, proses, cakupan, dan perencanaan pengujian pada Website & Church Management System GKJW Jemaat Mulyorejo.

Dokumen ini menjadi acuan dalam memastikan sistem telah memenuhi requirements, berjalan sesuai expected behavior, memiliki kualitas yang memadai, dan memenuhi acceptance criteria sebelum deployment atau release.

## 1.2 Objectives

Dokumen ini bertujuan untuk:

* Memastikan functionality berjalan sesuai requirement.

* Memastikan system behavior sesuai expected results.

* Mengidentifikasi defects dan inconsistencies.

* Memvalidasi access control dan permissions.

* Memastikan data integrity.

* Memvalidasi security-related requirements.

* Memastikan usability dan responsive behavior.

* Menetapkan testing workflow.

* Menetapkan defect management process.

* Menetapkan release testing criteria.

## 1.3 Scope

Testing mencakup:

* Functional testing.

* Integration testing.

* API testing.

* UI testing.

* End-to-end testing.

* Regression testing.

* Security testing.

* Performance evaluation.

* Responsive testing.

* User acceptance testing.

* Pilot testing.

* Release validation.

## 1.4 Testing Objectives

Testing harus memastikan bahwa:

| Objective | Description |
| :---- | :---- |
| Functionality | Features berjalan sesuai requirements |
| Reliability | Sistem beroperasi secara konsisten |
| Data Integrity | Data tidak mengalami corruption atau perubahan yang tidak sesuai |
| Security | Access dan data protection requirements terpenuhi |
| Usability | Sistem dapat digunakan sesuai intended workflow |
| Compatibility | Sistem berfungsi pada environment dan browser yang ditargetkan |
| Performance | Sistem memiliki performance yang dapat diterima |
| Maintainability | Changes tidak menimbulkan unnecessary regressions |

## 1.5 Document Relationship

Testing Strategy & Test Plan merupakan dokumentasi terpisah dan berkaitan dengan:

* PRD.

* SRS.

* SDD.

* Development Document.

* Database Design.

* Security Specification.

* Deployment & Infrastructure Guide.

Testing harus mengacu pada requirements dan technical specifications yang relevan.

---

# 2\. Testing Principles

## 2.1 Requirement-Based Testing

Testing harus memiliki hubungan dengan requirement yang telah ditetapkan.

## 2.2 Risk-Based Testing

Testing priority harus mempertimbangkan risk dan impact.

Area dengan risiko tinggi harus memperoleh testing coverage yang lebih besar.

## 2.3 Early Testing

Testing harus dilakukan sejak tahap development dan tidak hanya pada akhir development.

## 2.4 Continuous Testing

Testing dilakukan sepanjang development lifecycle sesuai perubahan dan scope.

## 2.5 Regression Awareness

Changes harus mempertimbangkan kemungkinan impact terhadap existing functionality.

## 2.6 Defect Prevention

Testing tidak hanya bertujuan menemukan defects, tetapi juga membantu mencegah defects melalui validation, review, dan feedback.

## 2.7 Independent Validation

Testing harus mempertimbangkan independent validation apabila memungkinkan, khususnya pada critical functionality, permission-sensitive functionality, dan release validation.

---

# 3\. Testing Methodology

## 3.1 Testing Approach

Testing menggunakan kombinasi:

* Manual Testing.

* Automated Testing.

* Risk-Based Testing.

* Requirement-Based Testing.

* Exploratory Testing.

## 3.2 Testing Lifecycle

Testing lifecycle:

1. Requirement analysis.

2. Test planning.

3. Test design.

4. Test preparation.

5. Test execution.

6. Defect reporting.

7. Defect resolution.

8. Retesting.

9. Regression testing.

10. Test evaluation.

11. Test reporting.

## 3.3 Testing Workflow

Requirement Review  
       \|  
       v  
Test Planning  
       \|  
       v  
Test Case Design  
       \|  
       v  
Test Preparation  
       \|  
       v  
Test Execution  
       \|  
       v  
Defect Found?  
   /       \\  
 Yes        No  
  \|          \|  
  v          v  
Report       Test Result  
Defect       Evaluation  
  \|  
  v  
Developer Fix  
  \|  
  v  
Retesting  
  \|  
  v  
Regression Testing  
  \|  
  v  
Final Evaluation

## 3.4 Testing Prioritization

Testing priority ditentukan berdasarkan:

* Business impact.

* Security impact.

* Data integrity.

* User impact.

* Functional criticality.

* Dependency.

* Change scope.

* Defect severity.

---

# 4\. Testing Types

## 4.1 Functional Testing

Functional testing digunakan untuk memvalidasi bahwa functionality berjalan sesuai requirements.

Testing mencakup:

* Input validation.

* Data processing.

* CRUD operations.

* Business rules.

* Workflow.

* Permission.

* Status transitions.

* Data display.

* Data persistence.

## 4.2 Unit Testing

Unit testing digunakan untuk menguji isolated components atau logic.

Unit testing mencakup:

* Functions.

* Utilities.

* Business logic.

* Validation logic.

* Application services.

* Selected components.

Tools:

* Vitest.

## 4.3 Component Testing

Component testing digunakan untuk memvalidasi behavior UI components.

Testing dapat mencakup:

* Rendering.

* User interaction.

* Input handling.

* State changes.

* Validation feedback.

* Conditional rendering.

## 4.4 Integration Testing

Integration testing digunakan untuk memvalidasi interaction antar-components, services, modules, dan data access layers.

Testing dapat mencakup:

* API and application interaction.

* Database interaction.

* Module interaction.

* Authentication integration.

* External service integration.

## 4.5 API Testing

API testing digunakan untuk memvalidasi API endpoints.

Testing mencakup:

* Request validation.

* Response validation.

* HTTP status codes.

* Authentication.

* Authorization.

* Error handling.

* Pagination.

* Filtering.

* Sorting.

* Rate limiting.

* Data integrity.

## 4.6 End-to-End Testing

E2E testing digunakan untuk menguji end-to-end user workflows.

Tools:

* Playwright.

Testing harus mempertimbangkan critical workflows dan selected regression scenarios.

## 4.7 Regression Testing

Regression testing digunakan untuk memastikan changes tidak merusak existing functionality.

Regression scope ditentukan berdasarkan:

* Changed functionality.

* Dependency.

* Module impact.

* Risk.

* Previous defects.

* Critical workflows.

## 4.8 Security Testing

Security testing digunakan untuk memvalidasi security controls.

Testing mencakup:

* Authentication.

* Authorization.

* Permission.

* Session management.

* Input validation.

* API access control.

* Rate limiting.

* CSRF protection.

* File upload.

* Sensitive data exposure.

* Security configuration.

## 4.9 Responsive Testing

Responsive testing digunakan untuk memvalidasi interface pada berbagai viewport.

Target:

* Desktop.

* Tablet.

* Mobile.

Testing mencakup:

* Layout.

* Navigation.

* Forms.

* Tables.

* Dialogs.

* Content readability.

* Interactive elements.

## 4.10 Performance Testing

Performance evaluation digunakan untuk mengevaluasi responsiveness dan resource utilization.

Performance testing dapat mencakup:

* Page loading.

* API response.

* Database query.

* Concurrent access.

* Large dataset behavior.

* File processing.

* Performance bottlenecks.

Performance targets harus ditetapkan berdasarkan requirement, infrastructure, dan evaluation results.

## 4.11 Exploratory Testing

Exploratory testing digunakan untuk mengidentifikasi behavior atau issues yang mungkin tidak tercakup dalam scripted test cases.

Exploratory testing dapat digunakan untuk:

* Usability.

* Unexpected workflows.

* Edge cases.

* Cross-module interaction.

* Error handling.

* UI inconsistencies.

## 4.12 User Acceptance Testing

UAT digunakan untuk mengevaluasi apakah sistem memenuhi kebutuhan operasional pengguna.

UAT dilakukan berdasarkan:

* Operational requirements.

* Acceptance criteria.

* Business workflows.

* User feedback.

* UAT scenarios.

---

# 5\. Testing Levels

Testing dilakukan pada beberapa level.

| Level | Purpose | Responsibility |
| :---- | :---- | :---- |
| Unit Testing | Validate isolated logic | Developer |
| Component Testing | Validate UI component behavior | Developer |
| Integration Testing | Validate interaction between components/modules | Developer & QA |
| API Testing | Validate API behavior and contract | Developer & QA |
| System Testing | Validate overall system functionality | QA |
| Regression Testing | Validate existing functionality after changes | QA & Developer |
| UAT | Validate operational acceptance | Selected users and stakeholders |
| Pilot Testing | Validate system in controlled operational evaluation | Selected church officers |

Testing responsibility dapat menyesuaikan team structure.

---

# 6\. Test Environment

## 6.1 Environment

Testing menggunakan environment berikut:

| Environment | Purpose |
| :---- | :---- |
| Development | Development validation |
| Staging | Integration, system testing, UAT, and pilot testing |
| Production | Live system and post-deployment validation |

## 6.2 Development Environment

Development environment digunakan untuk:

* Unit testing.

* Component testing.

* Developer validation.

* API testing.

* Integration testing awal.

## 6.3 Staging Environment

Staging digunakan untuk:

* System testing.

* Integration validation.

* Regression testing.

* UAT.

* Pilot testing.

* Release validation.

## 6.4 Production Environment

Production testing harus terbatas pada approved verification activities.

Testing yang berisiko terhadap data real atau operational availability tidak boleh dilakukan tanpa authorization.

## 6.5 Environment Separation

Ketentuan:

* Database harus terpisah.

* Credentials harus terpisah.

* Testing data harus menggunakan dummy data.

* Production data tidak boleh digunakan secara sembarangan.

* Testing environment harus mengikuti security requirements.

---

# 7\. Test Data Management

## 7.1 General

Test data digunakan untuk mendukung testing dan validation.

Test data harus dibuat sesuai testing scope.

## 7.2 Test Data Requirements

Test data harus:

* Memiliki purpose yang jelas.

* Memiliki data variation yang memadai.

* Mempertimbangkan edge cases.

* Mempertimbangkan validation.

* Mempertimbangkan permissions.

* Mempertimbangkan data relationships.

* Tidak menggunakan sensitive Production data secara sembarangan.

## 7.3 Test Data Categories

Test data dapat mencakup:

* Valid data.

* Invalid data.

* Boundary data.

* Empty data.

* Duplicate data.

* Incomplete data.

* Data dengan relationships.

* Data dengan different statuses.

* Data dengan different permissions.

## 7.4 Data Cleanup

Test data cleanup harus dilakukan apabila diperlukan untuk menjaga environment tetap terorganisasi dan dapat digunakan kembali.

Cleanup harus mempertimbangkan dependencies dan test reproducibility.

---

# 8\. Test Case Design Standards

## 8.1 General

Test cases harus dibuat secara terstruktur dan dapat dieksekusi oleh tester lain.

## 8.2 Test Case Components

Test case dapat memiliki struktur berikut:

| Field | Description |
| :---- | :---- |
| Test Case ID | Unique identifier |
| Test Scenario | Scenario yang diuji |
| Module | Module terkait |
| Requirement Reference | Requirement yang menjadi dasar |
| Preconditions | Kondisi sebelum test |
| Test Steps | Langkah pengujian |
| Test Data | Data yang digunakan |
| Expected Result | Hasil yang diharapkan |
| Actual Result | Hasil aktual |
| Status | Test execution status |
| Priority | Testing priority |
| Notes | Additional information |

## 8.3 Test Case Naming

Test Case ID harus memiliki format yang konsisten.

Contoh:

TC-MBR-001  
TC-FIN-001  
TC-EVT-001  
TC-AUTH-001  
TC-DOC-001

Prefix dapat disesuaikan berdasarkan module.

## 8.4 Test Case Quality

Test cases harus:

* Memiliki objective yang jelas.

* Memiliki preconditions apabila diperlukan.

* Memiliki steps yang dapat diikuti.

* Memiliki expected result.

* Mengacu pada requirement.

* Memiliki scope yang jelas.

* Mempertimbangkan negative scenarios.

## 8.5 Test Case Coverage

Test case coverage harus mempertimbangkan:

* Requirements.

* Critical workflows.

* Permissions.

* Business rules.

* Validation.

* Error scenarios.

* Data integrity.

* Regression impact.

---

# 9\. Test Execution Standards

## 9.1 General

Test execution harus dilakukan berdasarkan approved testing scope dan test cases.

## 9.2 Execution Process

Test execution:

1. Review test case.

2. Prepare environment.

3. Prepare test data.

4. Execute test steps.

5. Compare actual dan expected results.

6. Record result.

7. Report defect apabila ditemukan.

8. Evaluate testing outcome.

## 9.3 Execution Status

| Status | Description |
| :---- | :---- |
| Pass | Actual result sesuai expected result |
| Fail | Actual result tidak sesuai expected result |
| Blocked | Test tidak dapat dijalankan karena blocker |
| Not Run | Test belum dijalankan |
| Retest | Test sedang dijalankan kembali setelah fix |

## 9.4 Evidence

Testing evidence dapat mencakup:

* Screenshot.

* Screen recording apabila diperlukan.

* API response.

* Logs.

* Database verification apabila authorized.

* Test execution notes.

Evidence harus mempertimbangkan privacy dan sensitive data.

## 9.5 Test Result Recording

Test results harus dicatat pada testing documentation atau testing management system yang digunakan.

---

# 10\. Defect Management

## 10.1 General

Defect management digunakan untuk mengidentifikasi, melaporkan, tracking, resolving, dan validating defects.

## 10.2 Defect Definition

Defect merupakan kondisi ketika actual behavior tidak sesuai dengan expected behavior, requirement, acceptance criteria, atau established system standards.

## 10.3 Defect Report

Defect report harus mencakup:

| Field | Description |
| :---- | :---- |
| Defect ID | Unique identifier |
| Title | Defect description |
| Module | Affected module |
| Environment | Environment tempat defect ditemukan |
| Severity | Defect impact |
| Priority | Fix urgency |
| Steps to Reproduce | Steps untuk reproduksi |
| Expected Result | Expected behavior |
| Actual Result | Actual behavior |
| Evidence | Supporting evidence |
| Status | Defect status |
| Reporter | Defect reporter |
| Assigned Developer | Responsible developer |

## 10.4 Defect Severity

Severity digunakan untuk menggambarkan impact defect.

| Severity | Description |
| :---- | :---- |
| Critical | Defect menyebabkan critical system impact, serious security impact, data integrity compromise, atau core system failure |
| High | Defect mengganggu major functionality dan tidak memiliki practical workaround |
| Medium | Defect mengganggu functionality tetapi memiliki workaround atau impact terbatas |
| Low | Minor issue dengan limited functional impact |

Severity harus ditentukan berdasarkan actual impact, bukan hanya developer effort.

## 10.5 Defect Priority

Priority digunakan untuk menentukan urgency of resolution.

| Priority | Description |
| :---- | :---- |
| P1 | Immediate or release-blocking |
| P2 | High priority |
| P3 | Normal priority |
| P4 | Low priority |

Priority dapat mempertimbangkan:

* Business impact.

* Security.

* Data integrity.

* User impact.

* Release timeline.

* Workaround availability.

## 10.6 Defect Lifecycle

Baseline defect lifecycle:

New  
 \|  
 v  
Triaged  
 \|  
 v  
Assigned  
 \|  
 v  
In Progress  
 \|  
 v  
Fixed  
 \|  
 v  
Ready for Retest  
 \|  
 v  
Retesting  
 \|  
 ├── Passed \-\> Closed  
 \|  
 └── Failed \-\> Reopened

Additional statuses dapat digunakan sesuai defect management workflow.

## 10.7 Defect Retesting

Retesting harus memastikan defect telah diperbaiki sesuai expected result.

## 10.8 Regression Testing

Regression testing harus dilakukan apabila defect fix memiliki impact terhadap:

* Related features.

* Shared components.

* APIs.

* Database.

* Permissions.

* Business logic.

## 10.9 Defect Closure

Defect dapat ditutup apabila:

* Fix telah diverifikasi.

* Expected behavior terpenuhi.

* Evidence tersedia apabila diperlukan.

* Relevant regression testing telah dilakukan.

---

# 11\. Testing Coverage & Traceability

## 11.1 General

Testing harus memiliki traceability terhadap requirements.

## 11.2 Requirement Traceability

Requirement Traceability Matrix (RTM) digunakan untuk menghubungkan requirements dengan test cases.

## 11.3 RTM Components

RTM dapat mencakup:

| Field | Description |
| :---- | :---- |
| Requirement ID | Requirement identifier |
| Requirement Description | Requirement summary |
| Module | Related module |
| Test Case ID | Related test cases |
| Testing Status | Test coverage status |
| Defect Reference | Related defect |
| Notes | Additional information |

## 11.4 Coverage Evaluation

Coverage evaluation harus mempertimbangkan:

* Requirements tested.

* Test cases executed.

* Passed test cases.

* Failed test cases.

* Blocked test cases.

* Critical requirements.

* Defect status.

## 11.5 Critical Requirements

Critical requirements harus memiliki testing coverage yang memadai sebelum release.

Critical requirements dapat mencakup:

* Authentication.

* Authorization.

* Member data access.

* Financial transactions.

* Data integrity.

* Administrative records.

* Backup and recovery.

* Sensitive data protection.

---

# 12\. API Testing Strategy

## 12.1 General

API testing digunakan untuk memastikan API behavior sesuai API contract, security requirements, dan expected functionality.

## 12.2 API Testing Scope

API testing mencakup:

* Endpoint behavior.

* Request validation.

* Response structure.

* Status codes.

* Authentication.

* Authorization.

* Pagination.

* Filtering.

* Sorting.

* Error handling.

* Rate limiting.

* Data integrity.

## 12.3 Positive Testing

Positive testing memvalidasi requests yang memenuhi requirements.

## 12.4 Negative Testing

Negative testing memvalidasi behavior terhadap:

* Invalid inputs.

* Missing fields.

* Incorrect types.

* Unauthorized access.

* Forbidden access.

* Invalid parameters.

* Duplicate data.

* Invalid status transitions.

## 12.5 API Security Testing

API testing harus mempertimbangkan:

* Authentication bypass.

* Authorization failures.

* Data exposure.

* Input validation.

* Rate limiting.

* CSRF requirements.

* Error disclosure.

## 12.6 API Testing Documentation

API test cases harus memiliki:

* Endpoint.

* Method.

* Request.

* Preconditions.

* Expected status.

* Expected response.

* Actual result.

* Test status.

---

# 13\. Security Testing Strategy

## 13.1 General

Security testing digunakan untuk mengevaluasi security controls.

Security testing harus mengikuti Security Specification.

## 13.2 Authentication Testing

Testing mencakup:

* Valid login.

* Invalid credentials.

* Session behavior.

* Logout.

* Session expiration.

* Password recovery.

* Account activation.

* Login rate limiting.

## 13.3 Authorization Testing

Testing mencakup:

* Role access.

* Permission access.

* Unauthorized actions.

* Forbidden actions.

* Multi-role behavior.

* Sensitive data access.

* Finance access boundaries.

## 13.4 Data Protection Testing

Testing mencakup:

* Sensitive data exposure.

* Unauthorized exports.

* Data visibility.

* Access restrictions.

* Data handling.

## 13.5 File Upload Testing

Testing mencakup:

* Allowed file types.

* Invalid file types.

* File size limits.

* MIME validation.

* Malware scanning behavior.

* File access restrictions.

* Public/private storage separation.

## 13.6 Security Test Evaluation

Security defects harus dievaluasi berdasarkan impact dan risk.

Security-related defects dapat menjadi release blocker.

---

# 14\. UI/UX Testing Strategy

## 14.1 General

UI/UX testing digunakan untuk memastikan interface sesuai design standards dan expected behavior.

## 14.2 UI Testing

Testing mencakup:

* Rendering.

* Layout.

* Interaction.

* Navigation.

* Forms.

* Validation.

* Dialogs.

* Dropdowns.

* Tables.

* Pagination.

* Loading states.

* Empty states.

* Error states.

## 14.3 Responsive Testing

Testing harus mempertimbangkan:

* Desktop.

* Tablet.

* Mobile.

## 14.4 Accessibility Testing

Testing dapat mempertimbangkan:

* Keyboard navigation.

* Focus states.

* Semantic elements.

* Labels.

* Contrast.

* Accessible interactions.

* Screen reader considerations.

## 14.5 UI/UX Evaluation

UI/UX defects harus dicatat berdasarkan:

* Usability impact.

* Visual inconsistency.

* Interaction failure.

* Accessibility impact.

* Responsive impact.

---

# 15\. Regression Testing Strategy

## 15.1 General

Regression testing digunakan untuk memastikan changes tidak merusak existing functionality.

## 15.2 Regression Scope

Regression scope ditentukan berdasarkan:

* Changed feature.

* Affected module.

* Shared dependencies.

* API impact.

* Database impact.

* Permission impact.

* Previous defects.

* Risk.

## 15.3 Regression Categories

Regression testing dapat dibagi menjadi:

* Module regression.

* Integration regression.

* Critical workflow regression.

* Permission regression.

* API regression.

* UI regression.

## 15.4 Regression Selection

Regression test cases harus dipilih berdasarkan impact analysis.

Tidak seluruh test cases harus dijalankan pada setiap change apabila scope dan risk memungkinkan selective regression.

## 15.5 Critical Regression Suite

Critical regression suite harus mencakup selected system workflows yang memiliki high business atau security impact.

Critical regression suite dapat berkembang mengikuti system maturity.

---

# 16\. Automated Testing Strategy

## 16.1 General

Automation digunakan untuk mendukung repeatability, consistency, dan efficient testing.

Automation tidak menggantikan manual testing sepenuhnya.

## 16.2 Automation Tools

| Tool | Purpose |
| :---- | :---- |
| Vitest | Unit and selected component testing |
| Playwright | End-to-end testing |

Additional tools dapat dievaluasi apabila memiliki justification.

## 16.3 Automation Scope

Automation dapat mencakup:

* Unit tests.

* Validation logic.

* Selected component tests.

* API-related tests.

* Critical E2E workflows.

* Regression scenarios.

## 16.4 Automation Priority

Automation priority harus mempertimbangkan:

* Frequency.

* Criticality.

* Repeatability.

* Stability.

* Business impact.

* Maintenance cost.

## 16.5 Automation Maintenance

Automated tests harus:

* Memiliki reliable test data.

* Menghindari unnecessary dependencies.

* Memiliki clear assertions.

* Memiliki maintainable structure.

* Diperbarui apabila behavior berubah.

---

# 17\. Test Plan

## 17.1 General

Test Plan digunakan untuk merencanakan testing berdasarkan testing scope, development phase, release, atau project milestone.

Testing Strategy menetapkan overall testing approach, sedangkan Test Plan menetapkan testing execution plan yang lebih spesifik.

## 17.2 Test Plan Components

Test Plan harus mencakup:

* Testing scope.

* Testing objectives.

* Testing environment.

* Testing schedule.

* Testing team.

* Test data.

* Test cases.

* Testing methods.

* Testing tools.

* Defect management.

* Entry criteria.

* Exit criteria.

* Risks.

* Reporting.

## 17.3 Test Plan Scope

Scope testing harus ditentukan berdasarkan:

* Feature.

* Module.

* Release.

* Change.

* Requirement.

* Risk.

## 17.4 Testing Schedule

Testing schedule harus mempertimbangkan:

* Development completion.

* Testing preparation.

* Test execution.

* Defect resolution.

* Retesting.

* Regression.

* UAT.

* Release validation.

## 17.5 Test Plan Responsibility

| Role | Responsibility |
| :---- | :---- |
| QA | Test planning, test design, execution, reporting |
| Developer | Unit testing, defect resolution, technical validation |
| Reviewer | Code and technical validation |
| Super Admin | Technical evaluation and release oversight |
| Admin Gereja | Operational validation and acceptance |
| Selected Users | UAT and pilot feedback |

Responsibility dapat disesuaikan dengan project team structure.

---

# 18\. Entry & Exit Criteria

## 18.1 Entry Criteria

Testing dapat dimulai apabila:

* Scope testing telah ditentukan.

* Requirement tersedia.

* Environment siap.

* Test data tersedia.

* Build atau implementation tersedia.

* Test cases telah disiapkan sesuai scope.

* Testing dependencies tersedia.

## 18.2 Exit Criteria

Testing dapat dianggap selesai apabila:

* Required test cases telah dieksekusi.

* Critical workflows telah diuji.

* Critical defects telah ditangani.

* Release-blocking defects telah ditangani atau memiliki approved disposition.

* Required regression telah dilakukan.

* Testing results telah dicatat.

* Relevant acceptance criteria telah dievaluasi.

* Testing summary telah disiapkan apabila diperlukan.

## 18.3 Release Blockers

Release tidak boleh dilanjutkan apabila terdapat unresolved defects yang:

* Memiliki critical impact terhadap security.

* Menyebabkan serious data integrity issues.

* Menyebabkan core functionality tidak dapat digunakan.

* Menyebabkan unauthorized access.

* Mengganggu critical operational workflows secara signifikan.

Release blocker exceptions harus melalui explicit evaluation dan approval.

---

# 19\. UAT Strategy

## 19.1 General

User Acceptance Testing digunakan untuk mengevaluasi apakah sistem memenuhi kebutuhan operasional.

## 19.2 UAT Participants

UAT dapat melibatkan selected church officers dan operational stakeholders.

## 19.3 UAT Scope

UAT harus mempertimbangkan:

* Operational workflows.

* User experience.

* Permission behavior.

* Data processing.

* Reports.

* Forms.

* Main system functionality.

## 19.4 UAT Scenarios

UAT scenarios harus disusun berdasarkan operational requirements.

Scenario dapat mencakup:

* Member management.

* Ministry management.

* Worship schedule.

* Event management.

* Church administration.

* Finance.

* Content management.

* Documents.

* Notifications.

* Reporting.

## 19.5 UAT Result

UAT results harus mencakup:

* Scenario.

* Expected behavior.

* Actual behavior.

* Result.

* Feedback.

* Defects.

* Acceptance status.

## 19.6 UAT Acceptance

UAT acceptance harus mempertimbangkan:

* Requirement fulfillment.

* Critical defects.

* Operational usability.

* Permissions.

* Data integrity.

* Stakeholder feedback.

---

# 20\. Pilot Testing Strategy

## 20.1 General

Pilot testing dilakukan untuk mengevaluasi sistem dalam controlled environment sebelum official launch.

## 20.2 Pilot Participants

Pilot testing direncanakan melibatkan 5–10 selected church officers.

## 20.3 Pilot Duration

Pilot testing direncanakan selama 2–4 minggu.

## 20.4 Pilot Environment

Pilot testing dilakukan pada Staging environment dengan dummy data sesuai pilot scope.

## 20.5 Pilot Feedback

Feedback dikumpulkan melalui Google Forms.

Feedback categories:

* Bug/Error.

* Usability.

* Feature Request.

* Improvement.

## 20.6 Pilot Evaluation

Pilot evaluation harus mempertimbangkan:

* System functionality.

* User experience.

* Permission correctness.

* Security.

* Data integrity.

* Critical defects.

* Operational feedback.

* Improvement opportunities.

## 20.7 Pilot Evaluation Report

Pilot Evaluation Report harus mencakup:

* Pilot scope.

* Participants.

* Duration.

* Testing scenarios.

* Feedback summary.

* Defects.

* Evaluation.

* Recommendations.

* Acceptance decision.

---

# 21\. Test Reporting

## 21.1 General

Testing report digunakan untuk menyampaikan testing outcomes dan system quality evaluation.

## 21.2 Test Summary Report

Test Summary Report dapat mencakup:

* Testing scope.

* Testing environment.

* Test execution summary.

* Passed test cases.

* Failed test cases.

* Blocked test cases.

* Defects.

* Severity distribution.

* Regression results.

* Security testing results.

* Coverage summary.

* Risks.

* Recommendations.

* Release readiness.

## 21.3 Test Execution Summary

Summary dapat menggunakan:

| Metric | Description |
| :---- | :---- |
| Total Test Cases | Total test cases |
| Passed | Test cases passed |
| Failed | Test cases failed |
| Blocked | Test cases blocked |
| Not Run | Test cases not executed |
| Defects | Total defects reported |

## 21.4 Defect Summary

Defect summary dapat mencakup:

* Total defects.

* Critical defects.

* High defects.

* Medium defects.

* Low defects.

* Open defects.

* Closed defects.

* Reopened defects.

## 21.5 Release Readiness

Release readiness harus mempertimbangkan testing outcomes dan release criteria.

Testing report menjadi salah satu input untuk release decision.

---

# 22\. Testing Governance

## 22.1 General

Testing governance mengatur testing responsibilities, testing standards, execution control, reporting, dan acceptance.

## 22.2 QA Responsibility

QA bertanggung jawab terhadap:

* Test planning.

* Test case design.

* Test execution.

* Defect reporting.

* Retesting.

* Regression testing.

* Testing evaluation.

* Test reporting.

## 22.3 Developer Responsibility

Developer bertanggung jawab terhadap:

* Unit testing.

* Component testing sesuai scope.

* Technical validation.

* Defect resolution.

* Test support.

* CI validation.

## 22.4 Technical Authority

Technical authority bertanggung jawab terhadap:

* Technical testing evaluation.

* Security-related evaluation.

* Technical release assessment.

* Testing governance oversight.

## 22.5 Operational Acceptance

Admin Gereja dan selected users berperan dalam operational validation, UAT, pilot feedback, dan acceptance sesuai governance.

## 22.6 Testing Standards

Testing standards harus dievaluasi berdasarkan:

* Project maturity.

* System changes.

* Defect patterns.

* Testing results.

* Security requirements.

* Operational feedback.

## 22.7 Continuous Improvement

Testing process harus diperbaiki berdasarkan:

* Defect analysis.

* Testing effectiveness.

* Automation opportunities.

* Production incidents.

* Pilot evaluation.

* QA feedback.

* Developer feedback.

---

# END OF TESTING STRATEGY & TEST PLAN

**GKJW Jemaat Mulyorejo Website & Church Management System**

**Version 0.1 — Draft**
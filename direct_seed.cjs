#!/usr/bin/env node
/**
 * SyncBook Complete Demo Seed — triggers EVERY state in all portals
 */
const mysql = require('mysql2/promise');

let CLIENT_ID = 3, ACCOUNTANT_ID = 2, ADMIN_ID = 1;

async function main() {
  const conn = await mysql.createConnection(process.env.DATABASE_URL);
  console.log('Connected');

  const [cr] = await conn.execute("SELECT id FROM users WHERE role='client' ORDER BY id LIMIT 1");
  const [ar] = await conn.execute("SELECT id FROM users WHERE role='accountant' ORDER BY id LIMIT 1");
  const [dr] = await conn.execute("SELECT id FROM users WHERE role='admin' ORDER BY id LIMIT 1");
  if (cr.length) CLIENT_ID = cr[0].id;
  if (ar.length) ACCOUNTANT_ID = ar[0].id;
  if (dr.length) ADMIN_ID = dr[0].id;
  console.log(`client=${CLIENT_ID} accountant=${ACCOUNTANT_ID} admin=${ADMIN_ID}`);

  // Clean
  console.log('\n=== Cleaning ===');
  for (const t of ['ledger_entries','extracted_data','documents','transactions','vat_records',
    'employees','payroll_runs','payslips','bank_transactions','bank_accounts',
    'chart_of_accounts','audit_logs','notifications']) {
    await conn.execute(`DELETE FROM ${t}`);
  }

  // Client Profile
  await conn.execute(
    `INSERT INTO client_profiles (userId,companyName,companyNumber,vatNumber,address,phone,industry,fiscalYearEnd,currency)
     VALUES (?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE companyName=VALUES(companyName),vatNumber=VALUES(vatNumber),address=VALUES(address),phone=VALUES(phone)`,
    [CLIENT_ID,'TechCorp Solutions Ltd','12345678','GB123456789','14 Innovation Square, Manchester, M1 2AB','+44 161 234 5678','Technology Consulting','2024-03-31','GBP']
  );
  console.log('Client profile set');

  // Chart of Accounts
  const accounts = [
    [CLIENT_ID,'1000','Cash at Bank','asset','current_asset'],
    [CLIENT_ID,'1100','Trade Debtors','asset','current_asset'],
    [CLIENT_ID,'1200','Bank Account','asset','current_asset'],
    [CLIENT_ID,'1500','Computer Equipment','asset','fixed_asset'],
    [CLIENT_ID,'2000','Accounts Payable','liability','current_liability'],
    [CLIENT_ID,'2100','Trade Creditors','liability','current_liability'],
    [CLIENT_ID,'2200','VAT Control (Input)','liability','current_liability'],
    [CLIENT_ID,'2201','VAT Control (Output)','liability','current_liability'],
    [CLIENT_ID,'2300','PAYE / NI Payable','liability','current_liability'],
    [CLIENT_ID,'3000','Share Capital','equity','equity'],
    [CLIENT_ID,'3100','Retained Earnings','equity','equity'],
    [CLIENT_ID,'4000','Consultancy Revenue','income','revenue'],
    [CLIENT_ID,'4100','Training Revenue','income','revenue'],
    [CLIENT_ID,'5000','Purchases / Expenses','expense','cost_of_sales'],
    [CLIENT_ID,'7000','Wages & Salaries','expense','staff_costs'],
    [CLIENT_ID,'7100','Office Rent','expense','premises'],
    [CLIENT_ID,'7200','Cloud Hosting','expense','technology'],
    [CLIENT_ID,'7210','Software Subscriptions','expense','technology'],
    [CLIENT_ID,'7300','Utilities','expense','premises'],
    [CLIENT_ID,'7400','Travel & Subsistence','expense','travel'],
    [CLIENT_ID,'7500','Marketing & Advertising','expense','marketing'],
    [CLIENT_ID,'7600','Insurance','expense','administration'],
    [CLIENT_ID,'9100','Professional Fees','expense','administration'],
    [CLIENT_ID,'9200','Office Supplies','expense','administration'],
    [CLIENT_ID,'9300','Corporation Tax','expense','tax'],
  ];
  for (const [cid,code,name,type,sub] of accounts) {
    await conn.execute(
      'INSERT INTO chart_of_accounts (clientId,code,name,type,subtype,isSystem,isActive) VALUES (?,?,?,?,?,1,1)',
      [cid,code,name,type,sub]
    );
  }
  console.log(`${accounts.length} chart of accounts`);

  // Transactions — Jan to Apr 2024 spread across months for chart
  console.log('\n=== Transactions ===');
  const txs = [
    // JANUARY — Income
    [CLIENT_ID,'income','approved','NHS Digital','42000.00','0.00','0.0000','2024-01-08','Healthcare IT project Phase 1','professional_services','4000','INV-2024-001'],
    [CLIENT_ID,'income','approved','Barclays Bank PLC','28500.00','4750.00','0.2000','2024-01-15','Financial systems integration Jan','professional_services','4000','INV-2024-002'],
    [CLIENT_ID,'income','approved','Global Retail PLC','18500.00','3083.33','0.2000','2024-01-22','IT support retainer Q1','professional_services','4000','INV-2024-003'],
    // JANUARY — Expenses
    [CLIENT_ID,'expense','approved','British Gas Business','847.20','141.20','0.2000','2024-01-05','Gas supply January 2024','utilities','7300','BG-JAN-24'],
    [CLIENT_ID,'expense','approved','BT Business','156.00','26.00','0.2000','2024-01-07','Broadband January','utilities','7300','BT-JAN-24'],
    [CLIENT_ID,'expense','approved','Amazon Web Services','2847.63','474.61','0.2000','2024-01-31','Cloud hosting January','software','7200','AWS-JAN-24'],
    [CLIENT_ID,'expense','approved','Microsoft 365','450.00','75.00','0.2000','2024-01-31','M365 Business Premium x15','software','7210','MS365-JAN'],
    [CLIENT_ID,'expense','approved','Regus Business Centre','1200.00','200.00','0.2000','2024-01-01','Office rent January','rent','7100','REG-JAN'],
    [CLIENT_ID,'payroll','approved','Staff Payroll Jan','19300.00','0.00','0.0000','2024-01-31','Monthly payroll January - 5 employees','payroll','7000','PAY-JAN-24'],
    // FEBRUARY — Income
    [CLIENT_ID,'income','approved','Manchester City Council','32000.00','0.00','0.0000','2024-02-01','Government digital transformation','professional_services','4000','INV-2024-004'],
    [CLIENT_ID,'income','approved','StartUp Hub Ltd','8500.00','1416.67','0.2000','2024-02-14','Training workshop x3 sessions','professional_services','4100','INV-2024-005'],
    [CLIENT_ID,'income','approved','Tesco PLC','12000.00','2000.00','0.2000','2024-02-20','E-commerce platform audit','professional_services','4000','INV-2024-006'],
    // FEBRUARY — Expenses
    [CLIENT_ID,'expense','approved','Viking Direct Ltd','287.40','47.90','0.2000','2024-02-05','Office supplies February','office_supplies','9200','VD-FEB-24'],
    [CLIENT_ID,'expense','approved','Apex Digital Consulting','6450.00','1075.00','0.2000','2024-02-15','IT security audit Q1','professional_services','9100','ADC-24-01'],
    [CLIENT_ID,'expense','approved','HMRC','4200.00','0.00','0.0000','2024-02-20','Corporation tax Q4 2023','tax','9300','CT-Q4-23'],
    [CLIENT_ID,'expense','approved','Manchester Piccadilly','1053.75','175.63','0.2000','2024-02-22','Rail travel February','travel','7400','RAIL-FEB'],
    [CLIENT_ID,'expense','approved','Regus Business Centre','1200.00','200.00','0.2000','2024-02-01','Office rent February','rent','7100','REG-FEB'],
    [CLIENT_ID,'expense','approved','LinkedIn Marketing','650.00','108.33','0.2000','2024-02-28','LinkedIn B2B campaign Q1','marketing','7500','LI-Q1-24'],
    [CLIENT_ID,'payroll','approved','Staff Payroll Feb','19300.00','0.00','0.0000','2024-02-29','Monthly payroll February - 5 employees','payroll','7000','PAY-FEB-24'],
    // MARCH — Income
    [CLIENT_ID,'income','approved','NHS Digital','42000.00','0.00','0.0000','2024-03-01','Healthcare IT project Phase 2','professional_services','4000','INV-2024-007'],
    [CLIENT_ID,'income','approved','Barclays Bank PLC','9500.00','1583.33','0.2000','2024-03-15','Financial systems integration Mar','professional_services','4000','INV-2024-008'],
    [CLIENT_ID,'income','approved','Tesco PLC','7200.00','1200.00','0.2000','2024-03-28','Platform optimisation sprint','professional_services','4000','INV-2024-009'],
    // MARCH — Expenses
    [CLIENT_ID,'expense','approved','The Midland Hotel','345.00','57.50','0.2000','2024-03-05','Accommodation client meeting','travel','7400','HOT-MAR'],
    [CLIENT_ID,'expense','approved','British Gas Business','891.60','148.60','0.2000','2024-03-07','Gas supply March 2024','utilities','7300','BG-MAR-24'],
    [CLIENT_ID,'expense','approved','Amazon Web Services','3104.88','517.48','0.2000','2024-03-31','Cloud hosting March','software','7200','AWS-MAR-24'],
    [CLIENT_ID,'expense','approved','Aviva Business Insurance','892.50','0.00','0.0000','2024-03-15','Professional indemnity renewal','insurance','7600','AVI-24'],
    [CLIENT_ID,'expense','approved','Regus Business Centre','1200.00','200.00','0.2000','2024-03-01','Office rent March','rent','7100','REG-MAR'],
    [CLIENT_ID,'payroll','approved','Staff Payroll Mar','19300.00','0.00','0.0000','2024-03-31','Monthly payroll March - 5 employees','payroll','7000','PAY-MAR-24'],
    // APRIL — Income
    [CLIENT_ID,'income','approved','NHS Digital','35000.00','0.00','0.0000','2024-04-05','Healthcare IT project Phase 3','professional_services','4000','INV-2024-010'],
    [CLIENT_ID,'income','approved','Global Retail PLC','22000.00','3666.67','0.2000','2024-04-12','IT support retainer Q2','professional_services','4000','INV-2024-011'],
    [CLIENT_ID,'income','approved','Manchester City Council','15000.00','0.00','0.0000','2024-04-20','Digital transformation Phase 2','professional_services','4000','INV-2024-012'],
    // APRIL — Expenses
    [CLIENT_ID,'expense','approved','Amazon Web Services','2950.20','491.70','0.2000','2024-04-30','Cloud hosting April','software','7200','AWS-APR-24'],
    [CLIENT_ID,'expense','approved','Microsoft 365','450.00','75.00','0.2000','2024-04-30','M365 Business Premium April','software','7210','MS365-APR'],
    [CLIENT_ID,'expense','approved','Regus Business Centre','1200.00','200.00','0.2000','2024-04-01','Office rent April','rent','7100','REG-APR'],
    [CLIENT_ID,'expense','approved','British Gas Business','712.80','118.80','0.2000','2024-04-08','Gas supply April','utilities','7300','BG-APR-24'],
    [CLIENT_ID,'payroll','approved','Staff Payroll Apr','19300.00','0.00','0.0000','2024-04-30','Monthly payroll April - 5 employees','payroll','7000','PAY-APR-24'],
    // ANOMALY TRIGGERS
    [CLIENT_ID,'expense','approved','Suspicious Vendor Ltd','9999.99','1666.67','0.2000','2024-03-28','Consulting services','professional_services','9100','SUSP-001'],
    [CLIENT_ID,'expense','approved','Suspicious Vendor Ltd','9999.99','1666.67','0.2000','2024-03-28','Consulting services','professional_services','9100','SUSP-002'],
    [CLIENT_ID,'expense','approved','Cash Payment','5000.00','0.00','0.0000','2024-03-30','Cash payment no invoice','other','9100','CASH-001'],
    [CLIENT_ID,'expense','approved','Unknown Consultancy Ltd','47500.00','7916.67','0.2000','2024-04-15','Strategic consultancy unspecified scope','professional_services','9100','UNKN-001'],
    [CLIENT_ID,'expense','approved','ASDA Business','1847.50','307.92','0.2000','2024-03-23','Office equipment Saturday','office_supplies','9200','ASDA-SAT'],
  ];
  for (const [cid,type,status,vendor,amount,vat,vatRate,date,desc,cat,code,ref] of txs) {
    await conn.execute(
      'INSERT INTO transactions (clientId,type,status,vendorName,amount,vatAmount,vatRate,transactionDate,description,category,accountCode,reference,confidenceScore) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
      [cid,type,status,vendor,amount,vat,vatRate,date,desc,cat,code,ref,'0.920']
    );
  }
  console.log(`${txs.length} transactions`);

  // VAT Records Q1+Q2
  const vatRecs = [
    [CLIENT_ID,'output','20.00','28500.00','4750.00','33250.00','2024-Q1'],
    [CLIENT_ID,'output','20.00','18500.00','3083.33','21583.33','2024-Q1'],
    [CLIENT_ID,'output','20.00','8500.00','1416.67','9916.67','2024-Q1'],
    [CLIENT_ID,'output','20.00','9500.00','1583.33','11083.33','2024-Q1'],
    [CLIENT_ID,'output','20.00','12000.00','2000.00','14000.00','2024-Q1'],
    [CLIENT_ID,'output','20.00','7200.00','1200.00','8400.00','2024-Q1'],
    [CLIENT_ID,'input','20.00','847.20','141.20','988.40','2024-Q1'],
    [CLIENT_ID,'input','20.00','2847.63','474.61','3322.24','2024-Q1'],
    [CLIENT_ID,'input','20.00','450.00','75.00','525.00','2024-Q1'],
    [CLIENT_ID,'input','20.00','287.40','47.90','335.30','2024-Q1'],
    [CLIENT_ID,'input','20.00','6450.00','1075.00','7525.00','2024-Q1'],
    [CLIENT_ID,'input','20.00','1053.75','175.63','1229.38','2024-Q1'],
    [CLIENT_ID,'input','20.00','1200.00','200.00','1400.00','2024-Q1'],
    [CLIENT_ID,'output','20.00','22000.00','3666.67','25666.67','2024-Q2'],
    [CLIENT_ID,'input','20.00','2950.20','491.70','3441.90','2024-Q2'],
    [CLIENT_ID,'input','20.00','450.00','75.00','525.00','2024-Q2'],
  ];
  for (const [cid,type,rate,net,vat,gross,period] of vatRecs) {
    await conn.execute(
      'INSERT INTO vat_records (clientId,vatType,vatRate,netAmount,vatAmount,grossAmount,period) VALUES (?,?,?,?,?,?,?)',
      [cid,type,rate,net,vat,gross,period]
    );
  }
  console.log(`${vatRecs.length} VAT records`);

  // Employees
  const emps = [
    [CLIENT_ID,'James','Wilson','j.wilson@techcorp.co.uk','54000.00','1257L','AB123456C','2022-03-01','monthly'],
    [CLIENT_ID,'Sarah','Thompson','s.thompson@techcorp.co.uk','45600.00','1257L','CD234567D','2021-06-15','monthly'],
    [CLIENT_ID,'Mohammed','Al-Rashid','m.rashid@techcorp.co.uk','38400.00','1257L','EF345678E','2023-01-09','monthly'],
    [CLIENT_ID,'Emma','Clarke','e.clarke@techcorp.co.uk','43200.00','1257L','GH456789F','2022-09-01','monthly'],
    [CLIENT_ID,'David','Okonkwo','d.okonkwo@techcorp.co.uk','50400.00','1257L','IJ567890G','2023-04-17','monthly'],
  ];
  for (const [cid,fn,ln,email,salary,tax,ni,start,freq] of emps) {
    await conn.execute(
      'INSERT INTO employees (clientId,firstName,lastName,email,salary,taxCode,niNumber,startDate,payFrequency,isActive) VALUES (?,?,?,?,?,?,?,?,?,1)',
      [cid,fn,ln,email,salary,tax,ni,start,freq]
    );
  }
  console.log(`${emps.length} employees`);

  // Payroll Runs + Named Payslips
  const [empRows] = await conn.execute('SELECT id,firstName,lastName FROM employees WHERE clientId=? ORDER BY id', [CLIENT_ID]);
  const monthlyGross = [4500,3800,3200,3600,4200];
  const payRuns = [
    [CLIENT_ID,'2024-01-01','2024-01-31','2024-01-31','19300.00','3860.00','2316.00','579.00','12545.00'],
    [CLIENT_ID,'2024-02-01','2024-02-29','2024-02-29','19300.00','3860.00','2316.00','579.00','12545.00'],
    [CLIENT_ID,'2024-03-01','2024-03-31','2024-03-31','19300.00','3860.00','2316.00','579.00','12545.00'],
    [CLIENT_ID,'2024-04-01','2024-04-30','2024-04-30','19300.00','3860.00','2316.00','579.00','12545.00'],
  ];
  let totalPayslips = 0;
  for (const [cid,ps,pe,pd,gross,paye,ni,pension,net] of payRuns) {
    const [runRes] = await conn.execute(
      'INSERT INTO payroll_runs (clientId,periodStart,periodEnd,payDate,totalGross,totalPaye,totalNi,totalPension,totalNet,status,createdById) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      [cid,ps,pe,pd,gross,paye,ni,pension,net,'finalised',ACCOUNTANT_ID]
    );
    const runId = runRes.insertId;
    for (let i = 0; i < empRows.length; i++) {
      const g = monthlyGross[i] || 3860;
      const p = Math.round(g*0.20*100)/100;
      const n = Math.round(g*0.12*100)/100;
      const pen = Math.round(g*0.03*100)/100;
      const netP = Math.round((g-p-n-pen)*100)/100;
      await conn.execute(
        'INSERT INTO payslips (payrollRunId,employeeId,clientId,grossPay,paye,niEmployee,niEmployer,pension,netPay) VALUES (?,?,?,?,?,?,?,?,?)',
        [runId,empRows[i].id,CLIENT_ID,g,p,n,Math.round(n*1.138*100)/100,pen,netP]
      );
      totalPayslips++;
    }
  }
  console.log(`4 payroll runs, ${totalPayslips} payslips with names`);

  // Bank Account
  const [bankRes] = await conn.execute(
    'INSERT INTO bank_accounts (clientId,bankName,accountName,accountNumber,sortCode,currency,currentBalance,isActive) VALUES (?,?,?,?,?,?,?,1)',
    [CLIENT_ID,'Barclays Business','TechCorp Main Account','12345678','20-00-00','GBP','161162.80']
  );
  const bankId = bankRes.insertId;
  const bankTxs = [
    ['2024-01-02','Opening balance brought forward','32000.00','credit','32000.00','OB-2024',1],
    ['2024-01-05','British Gas Business DD','988.40','debit','31011.60','BG-JAN',1],
    ['2024-01-07','BT Business DD','182.00','debit','30829.60','BT-JAN',1],
    ['2024-01-08','NHS Digital INV-2024-001','42000.00','credit','72829.60','INV-001',1],
    ['2024-01-15','Barclays Bank PLC INV-2024-002','33250.00','credit','106079.60','INV-002',1],
    ['2024-01-22','Global Retail PLC INV-2024-003','21583.33','credit','127662.93','INV-003',1],
    ['2024-01-31','Amazon Web Services DD','3322.24','debit','124340.69','AWS-JAN',1],
    ['2024-01-31','Microsoft 365 DD','525.00','debit','123815.69','MS365-J',1],
    ['2024-01-31','Staff payroll January BACS','19300.00','debit','103115.69','PAY-JAN',1],
    ['2024-02-01','Manchester City Council INV-004','32000.00','credit','135115.69','INV-004',1],
    ['2024-02-14','StartUp Hub Ltd INV-005','9916.67','credit','145032.36','INV-005',1],
    ['2024-02-15','Apex Digital Consulting','7525.00','debit','137507.36','ADC-01',1],
    ['2024-02-20','HMRC Corporation Tax','4200.00','debit','133307.36','CT-Q4',1],
    ['2024-02-20','Tesco PLC INV-006','14000.00','credit','147307.36','INV-006',1],
    ['2024-02-29','Staff payroll February BACS','19300.00','debit','128007.36','PAY-FEB',1],
    ['2024-03-01','NHS Digital INV-007','42000.00','credit','170007.36','INV-007',1],
    ['2024-03-15','Barclays Bank PLC INV-008','11083.33','credit','181090.69','INV-008',1],
    ['2024-03-28','Tesco PLC INV-009','8400.00','credit','189490.69','INV-009',1],
    ['2024-03-31','Staff payroll March BACS','19300.00','debit','170190.69','PAY-MAR',1],
    ['2024-03-31','Amazon Web Services DD','3622.36','debit','166568.33','AWS-MAR',1],
    // Unreconciled - shows as "Pending" in bank rec
    ['2024-04-05','NHS Digital INV-010','35000.00','credit','201568.33','INV-010',0],
    ['2024-04-12','Global Retail PLC INV-011','25666.67','credit','227235.00','INV-011',0],
    ['2024-04-15','Unknown Consultancy Ltd payment','55416.67','debit','171818.33','UNKN-01',0],
    ['2024-04-20','Manchester City Council INV-012','15000.00','credit','186818.33','INV-012',0],
    ['2024-04-30','Staff payroll April BACS','19300.00','debit','167518.33','PAY-APR',0],
    ['2024-04-30','Amazon Web Services DD','3441.90','debit','164076.43','AWS-APR',0],
    ['2024-04-30','Microsoft 365 DD','525.00','debit','163551.43','MS365-A',0],
    ['2024-04-30','Suspicious Vendor Ltd x2','19999.98','debit','143551.45','SUSP-BO',0],
  ];
  for (const [date,desc,amount,type,balance,ref,reconciled] of bankTxs) {
    await conn.execute(
      'INSERT INTO bank_transactions (bankAccountId,clientId,transactionDate,description,amount,type,balance,reference,isReconciled) VALUES (?,?,?,?,?,?,?,?,?)',
      [bankId,CLIENT_ID,date,desc,amount,type,balance,ref,reconciled]
    );
  }
  console.log(`${bankTxs.length} bank transactions (20 reconciled, 8 pending)`);

  // Documents — ALL statuses
  console.log('\n=== Documents ===');
  const docs = [
    // APPROVED — green in client portal
    [CLIENT_ID,ACCOUNTANT_ID,'invoice_nhs_jan2024.pdf','docs/inv_nhs_jan.pdf','/uploads/demo/invoice_nhs_jan2024.pdf',52340,'application/pdf','invoice','approved',0.94,
     'NHS DIGITAL\nInvoice No: INV-2024-001\nDate: 08 January 2024\nTo: TechCorp Solutions Ltd\nDescription: Healthcare IT Project Phase 1\nNet: GBP 42,000.00\nVAT: GBP 0.00\nTotal: GBP 42,000.00'],
    [CLIENT_ID,CLIENT_ID,'receipt_aws_jan2024.pdf','docs/rcpt_aws_jan.pdf','/uploads/demo/receipt_amazon_aws_apr2024.pdf',18240,'application/pdf','receipt','approved',0.89,
     'Amazon Web Services EMEA SARL\nInvoice: AWS-JAN-24\nDate: 31 January 2024\nCloud Infrastructure Services\nNet: GBP 2,847.63\nVAT: GBP 474.61\nGross: GBP 3,322.24'],
    // PENDING REVIEW — yellow, shows in accountant queue with OCR text
    [CLIENT_ID,CLIENT_ID,'invoice_techcorp_apr2024.pdf','docs/inv_tc_apr.pdf','/uploads/demo/invoice_techcorp_apr2024.pdf',45231,'application/pdf','invoice','pending_review',0.88,
     'TECHCORP SOLUTIONS LTD\nInvoice No: INV-2024-013\nDate: 28 April 2024\nTo: SyncBook Client\nDescription: Software Development Services Sprint 14\nNet: GBP 15,000.00\nVAT 20%: GBP 3,000.00\nTotal: GBP 18,000.00\nPayment Terms: 14 days\nBank: Barclays 20-00-00 / 12345678'],
    [CLIENT_ID,CLIENT_ID,'receipt_aws_apr2024.pdf','docs/rcpt_aws_apr.pdf','/uploads/demo/receipt_amazon_aws_apr2024.pdf',22180,'application/pdf','receipt','pending_review',0.82,
     'Amazon Web Services EMEA SARL\nInvoice: AWS-APR-2024\nDate: 30/04/2024\nCloud Compute Services\nNet Amount: GBP 2,950.20\nVAT @ 20%: GBP 590.04\nTotal: GBP 3,540.24\nPaid via Direct Debit'],
    [CLIENT_ID,CLIENT_ID,'expense_travel_apr2024.pdf','docs/exp_travel_apr.pdf','/uploads/demo/expense_travel_may2024.pdf',19870,'application/pdf','expense_report','pending_review',0.61,
     'EXPENSE REPORT\nEmployee: James Wilson\nPeriod: April 2024\nTravel London-Manchester return: GBP 287.50\nHotel Premier Inn 2 nights: GBP 218.00\nSubsistence: GBP 67.50\nTotal: GBP 573.00\nVAT Reclaimable: GBP 55.42'],
    // REJECTED — red
    [CLIENT_ID,CLIENT_ID,'personal_expense_rejected.pdf','docs/personal.pdf','/uploads/demo/expense_travel_may2024.pdf',8240,'image/jpeg','receipt','rejected',0.45,
     'PERSONAL PURCHASE\nDate: 15/03/2024\nAmazon\nGaming headset - personal use\nTotal: GBP 249.99\nNOTE: Personal item not allowable'],
    // PROCESSING — blue spinner
    [CLIENT_ID,CLIENT_ID,'bank_statement_apr2024.pdf','docs/bank_stmt.pdf','/uploads/demo/bank_statement_barclays_apr2024.pdf',98430,'application/pdf','bank_statement','processing',0.00,''],
    // LOW CONFIDENCE — triggers "notify client to reupload"
    [CLIENT_ID,CLIENT_ID,'blurry_receipt.jpg','docs/blurry.jpg','/uploads/demo/expense_travel_may2024.pdf',34120,'image/jpeg','receipt','pending_review',0.38,
     'PARTIAL OCR - image quality low\nDate: [unclear]\nAmount: GBP [?]\nVAT: [not detected]\nVendor: [unclear text]'],
  ];

  const docIds = [];
  for (const [cid,uid,fn,fk,fu,fs,mt,dt,st,conf,ocr] of docs) {
    const [res] = await conn.execute(
      'INSERT INTO documents (clientId,uploadedById,fileName,fileKey,fileUrl,fileSize,mimeType,documentType,status,ocrConfidence,ocrRawText) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      [cid,uid,fn,fk,fu,fs,mt,dt,st,conf,ocr]
    );
    docIds.push(res.insertId);
  }

  // Extracted data — columns match schema exactly (no documentType column)
  // Order: docId, vendor, vendConf, amount, vatAmt, amtConf, dateConf, descConf, desc, invNum, txDate, cat, overallConf, hasLow
  await conn.execute(`INSERT INTO extracted_data (documentId,vendorName,vendorConfidence,amount,vatAmount,amountConfidence,dateConfidence,descriptionConfidence,description,invoiceNumber,transactionDate,category,overallConfidence,hasLowConfidenceFields) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [docIds[0],'NHS Digital','1.000','42000.00','0.00','1.000','0.950','1.000','Healthcare IT Phase 1','INV-2024-001','2024-01-08','professional_services','0.940',false]);
  await conn.execute(`INSERT INTO extracted_data (documentId,vendorName,vendorConfidence,amount,vatAmount,amountConfidence,dateConfidence,descriptionConfidence,description,invoiceNumber,transactionDate,category,overallConfidence,hasLowConfidenceFields) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [docIds[1],'Amazon Web Services','0.980','2847.63','474.61','0.960','0.900','0.950','Cloud Infrastructure Jan','AWS-JAN-24','2024-01-31','software','0.890',false]);
  await conn.execute(`INSERT INTO extracted_data (documentId,vendorName,vendorConfidence,amount,vatAmount,amountConfidence,dateConfidence,descriptionConfidence,description,invoiceNumber,transactionDate,category,overallConfidence,hasLowConfidenceFields) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [docIds[2],'TechCorp Solutions Ltd','0.950','15000.00','3000.00','0.930','0.890','0.910','Software Development Sprint 14','INV-2024-013','2024-04-28','professional_services','0.880',false]);
  await conn.execute(`INSERT INTO extracted_data (documentId,vendorName,vendorConfidence,amount,vatAmount,amountConfidence,dateConfidence,descriptionConfidence,description,invoiceNumber,transactionDate,category,overallConfidence,hasLowConfidenceFields) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [docIds[3],'Amazon Web Services','0.970','2950.20','590.04','0.940','0.880','0.920','Cloud Compute Services April','AWS-APR-2024','2024-04-30','software','0.820',false]);
  await conn.execute(`INSERT INTO extracted_data (documentId,vendorName,vendorConfidence,amount,vatAmount,amountConfidence,dateConfidence,descriptionConfidence,description,invoiceNumber,transactionDate,category,overallConfidence,hasLowConfidenceFields) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [docIds[4],'James Wilson (Expenses)','0.710','573.00','55.42','0.650','0.550','0.680','Travel expense report April 2024','EXP-APR-24','2024-04-30','travel','0.610',true]);
  console.log(`${docs.length} documents (2 approved, 3 pending, 1 rejected, 1 processing, 1 low-conf)`);

  // Ledger Entries
  console.log('\n=== Ledger Entries ===');
  const [approvedTxs] = await conn.execute(
    "SELECT id,clientId,type,amount,vatAmount,transactionDate FROM transactions WHERE clientId=? AND status='approved' ORDER BY transactionDate",
    [CLIENT_ID]
  );
  let ledgerCount = 0;
  for (const tx of approvedTxs) {
    const amount = parseFloat(tx.amount||0);
    const vat = parseFloat(tx.vatAmount||0);
    const net = Math.round((amount-vat)*100)/100;
    const period = (tx.transactionDate||'2024-01').substring(0,7);
    let entries = [];
    if (tx.type==='income') entries=[
      {code:'1100',name:'Trade Debtors',debit:amount,credit:0,type:'asset'},
      {code:'4000',name:'Sales Revenue',debit:0,credit:net,type:'revenue'},
      {code:'2201',name:'VAT Control (Output)',debit:0,credit:vat,type:'liability'},
    ];
    else if (tx.type==='expense') entries=[
      {code:'5000',name:'Purchases / Expenses',debit:net,credit:0,type:'expense'},
      {code:'2200',name:'VAT Control (Input)',debit:vat,credit:0,type:'asset'},
      {code:'2100',name:'Trade Creditors',debit:0,credit:amount,type:'liability'},
    ];
    else if (tx.type==='payroll') entries=[
      {code:'7000',name:'Wages & Salaries',debit:amount,credit:0,type:'expense'},
      {code:'2300',name:'PAYE / NI Payable',debit:0,credit:Math.round(amount*0.32*100)/100,type:'liability'},
      {code:'1200',name:'Bank Account',debit:0,credit:Math.round(amount*0.68*100)/100,type:'asset'},
    ];
    for (const e of entries) {
      await conn.execute(
        'INSERT INTO ledger_entries (clientId,transactionId,accountCode,accountName,accountType,debit,credit,description,period,postedAt) VALUES (?,?,?,?,?,?,?,?,?,NOW())',
        [tx.clientId,tx.id,e.code,e.name,e.type,e.debit.toFixed(2),e.credit.toFixed(2),`Tx #${tx.id}`,period]
      );
      ledgerCount++;
    }
  }
  console.log(`${ledgerCount} ledger entries for ${approvedTxs.length} transactions`);

  // Notifications — trigger notification bell
  console.log('\n=== Notifications ===');
  const notifs = [
    [CLIENT_ID,'Document Auto-Approved ✓','Your invoice invoice_nhs_jan2024.pdf was automatically approved (94% confidence).','success',0],
    [CLIENT_ID,'Document Needs Attention','Your expense report blurry_receipt.jpg has low extraction confidence (38%). Please re-upload a clearer image.','warning',0],
    [CLIENT_ID,'Document Rejected','personal_expense_rejected.pdf was rejected. Reason: Personal items are not allowable business expenses.','error',1],
    [CLIENT_ID,'New Report Available','Your Q1 2024 Profit & Loss report has been prepared by your accountant.','info',1],
    [ACCOUNTANT_ID,'⚠️ Manual Review Required','TechCorp Solutions Ltd: blurry_receipt.jpg has low confidence (38%) after re-upload. Manual review needed.','warning',0],
    [ACCOUNTANT_ID,'New Document Uploaded','TechCorp Solutions Ltd uploaded invoice_techcorp_apr2024.pdf — pending review.','info',0],
    [ACCOUNTANT_ID,'Anomaly Detected','Duplicate transaction detected: Suspicious Vendor Ltd £9,999.99 appears twice on 28 March.','warning',0],
    [ADMIN_ID,'Platform Update','5 new documents processed today. System operating normally.','info',1],
  ];
  for (const [uid,title,message,type,isRead] of notifs) {
    await conn.execute(
      'INSERT INTO notifications (userId,title,message,type,isRead) VALUES (?,?,?,?,?)',
      [uid,title,message,type,isRead]
    );
  }
  console.log(`${notifs.length} notifications`);

  // Audit Logs
  console.log('\n=== Audit Logs ===');
  const logs = [
    [ACCOUNTANT_ID,'accountant@syncbook.demo','accountant','document.approved','document',docIds[0],'{"confidence":0.94,"autoApproved":true}'],
    [ACCOUNTANT_ID,'accountant@syncbook.demo','accountant','document.approved','document',docIds[1],'{"confidence":0.89,"autoApproved":true}'],
    [CLIENT_ID,'client@syncbook.demo','client','document.uploaded','document',docIds[2],'{"fileName":"invoice_techcorp_apr2024.pdf"}'],
    [CLIENT_ID,'client@syncbook.demo','client','document.uploaded','document',docIds[4],'{"fileName":"expense_travel_apr2024.pdf"}'],
    [ACCOUNTANT_ID,'accountant@syncbook.demo','accountant','document.rejected','document',docIds[5],'{"reason":"Personal expense not allowable"}'],
    [ACCOUNTANT_ID,'accountant@syncbook.demo','accountant','payroll.run.created','payroll_run',1,'{"period":"2024-01","gross":19300}'],
    [ACCOUNTANT_ID,'accountant@syncbook.demo','accountant','vat.record.created','vat_record',1,'{"period":"2024-Q1","type":"output"}'],
    [ADMIN_ID,'admin@syncbook.demo','admin','user.role.updated','user',CLIENT_ID,'{"newRole":"client"}'],
    [CLIENT_ID,'client@syncbook.demo','client','profile.updated','client_profile',CLIENT_ID,'{"companyName":"TechCorp Solutions Ltd"}'],
    [ACCOUNTANT_ID,'accountant@syncbook.demo','accountant','anomaly.detected','transaction',null,'{"type":"duplicate","vendor":"Suspicious Vendor Ltd"}'],
  ];
  for (const [uid,email,role,action,entity,entityId,details] of logs) {
    await conn.execute(
      'INSERT INTO audit_logs (userId,userEmail,userRole,action,entityType,entityId,details) VALUES (?,?,?,?,?,?,?)',
      [uid,email,role,action,entity,entityId,details]
    );
  }
  console.log(`${logs.length} audit log entries`);

  // Verify
  console.log('\n=== Summary ===');
  const [[{txCount}]] = await conn.execute('SELECT COUNT(*) as txCount FROM transactions WHERE clientId=?',[CLIENT_ID]);
  const [[{income}]] = await conn.execute("SELECT COALESCE(SUM(amount),0) as income FROM transactions WHERE clientId=? AND type='income'",[CLIENT_ID]);
  const [[{expense}]] = await conn.execute("SELECT COALESCE(SUM(amount),0) as expense FROM transactions WHERE clientId=? AND type='expense'",[CLIENT_ID]);
  const [[{payroll}]] = await conn.execute("SELECT COALESCE(SUM(amount),0) as payroll FROM transactions WHERE clientId=? AND type='payroll'",[CLIENT_ID]);
  const net = Number(income) - Number(expense) - Number(payroll);
  console.log(`  Transactions: ${txCount}`);
  console.log(`  Revenue: £${Number(income).toLocaleString('en-GB',{minimumFractionDigits:2})}`);
  console.log(`  Expenses: £${Number(expense).toLocaleString('en-GB',{minimumFractionDigits:2})}`);
  console.log(`  Payroll: £${Number(payroll).toLocaleString('en-GB',{minimumFractionDigits:2})}`);
  console.log(`  Net: £${net.toLocaleString('en-GB',{minimumFractionDigits:2})}`);

  await conn.end();
  console.log('\n=== SEED COMPLETE ===');
}
main().catch(e => { console.error(e); process.exit(1); });

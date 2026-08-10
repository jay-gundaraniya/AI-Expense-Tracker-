import PDFDocument from 'pdfkit';
import { Parser } from 'json2csv';
import Income from '../models/Income.js';
import Expense from '../models/Expense.js';

/**
 * Helper to get transactions within a date range
 */
const getFinancialData = async (userId, startDate, endDate) => {
  const query = { user: userId };
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.date.$lte = end;
    }
  }

  const [incomes, expenses] = await Promise.all([
    Income.find(query).sort({ date: 1 }),
    Expense.find(query).sort({ date: 1 }),
  ]);

  return { incomes, expenses };
};

/**
 * @desc    Export financial reports in CSV format
 * @route   GET /api/v1/reports/csv
 * @access  Protected
 */
export const exportCSVReport = async (req, res) => {
  try {
    const { startDate, endDate, type = 'all' } = req.query;
    const { incomes, expenses } = await getFinancialData(req.user.id, startDate, endDate);

    let records = [];

    if (type === 'all' || type === 'income') {
      incomes.forEach((i) => {
        records.push({
          Type: 'Income',
          CategoryOrSource: i.source,
          Amount: i.amount,
          Date: i.date.toISOString().split('T')[0],
          PaymentMethod: 'N/A',
          Description: i.description || '',
        });
      });
    }

    if (type === 'all' || type === 'expense') {
      expenses.forEach((e) => {
        records.push({
          Type: 'Expense',
          CategoryOrSource: e.category,
          Amount: e.amount,
          Date: e.date.toISOString().split('T')[0],
          PaymentMethod: e.paymentMethod,
          Description: e.description || '',
        });
      });
    }

    // Sort combined records by Date
    records.sort((a, b) => new Date(a.Date) - new Date(b.Date));

    const fields = ['Type', 'CategoryOrSource', 'Amount', 'Date', 'PaymentMethod', 'Description'];
    const parser = new Parser({ fields });
    const csv = parser.parse(records);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=financial_report_${Date.now()}.csv`);
    return res.status(200).send(csv);
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

/**
 * @desc    Export monthly or yearly reports in PDF format
 * @route   GET /api/v1/reports/pdf
 * @access  Protected
 */
export const exportPDFReport = async (req, res) => {
  try {
    const { startDate, endDate, title = 'Financial Report' } = req.query;
    const { incomes, expenses } = await getFinancialData(req.user.id, startDate, endDate);

    const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);
    const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
    const balance = totalIncome - totalExpense;

    const doc = new PDFDocument({ margin: 50 });

    // Stream download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=report_${Date.now()}.pdf`);
    doc.pipe(res);

    // Title / Header
    doc.fillColor('#0f172a').fontSize(24).text(title, { align: 'center' });
    doc.fontSize(10).fillColor('#64748b').text(`Generated on ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown(2);

    // Summary Card
    const summaryY = doc.y;
    const cardHeight = 80;
    doc.fillColor('#f8fafc').rect(50, summaryY, 500, cardHeight).fill();
    
    doc.fillColor('#0f172a').fontSize(12).text('FINANCIAL OVERVIEW', 70, summaryY + 15, { bold: true });
    doc.fontSize(10).fillColor('#334155');
    doc.text(`Total Income: ₹${totalIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 70, summaryY + 45);
    doc.text(`Total Expenses: ₹${totalExpense.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 220, summaryY + 45);
    doc.text(`Net Balance: ₹${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 380, summaryY + 45);
    doc.y = summaryY + cardHeight + 25;

    // Table Header Helper
    const drawTableHeader = (y, cols) => {
      doc.fillColor('#0f172a').fontSize(10);
      cols.forEach((col) => {
        doc.text(col.label, col.x, y, { width: col.w, align: col.align });
      });
      doc.moveTo(50, y + 15).lineTo(550, y + 15).strokeColor('#e2e8f0').stroke();
    };

    // Table Row Helper
    const drawTableRow = (y, cols, data) => {
      doc.fillColor('#334155').fontSize(9);
      cols.forEach((col) => {
        doc.text(data[col.field], col.x, y, { width: col.w, align: col.align });
      });
    };

    // Draw Incomes Section
    doc.fillColor('#0f172a').fontSize(14).text('Income Details', 50, doc.y);
    doc.moveDown(0.5);

    const incomeCols = [
      { label: 'Date', x: 50, w: 80, align: 'left', field: 'date' },
      { label: 'Source', x: 140, w: 150, align: 'left', field: 'source' },
      { label: 'Description', x: 300, w: 150, align: 'left', field: 'description' },
      { label: 'Amount', x: 460, w: 90, align: 'right', field: 'amount' },
    ];

    let currentY = doc.y;
    drawTableHeader(currentY, incomeCols);
    currentY += 22;

    incomes.forEach((i) => {
      if (currentY > 700) {
        doc.addPage();
        currentY = 50;
        drawTableHeader(currentY, incomeCols);
        currentY += 22;
      }
      drawTableRow(currentY, incomeCols, {
        date: i.date.toISOString().split('T')[0],
        source: i.source,
        description: i.description || '—',
        amount: `+₹${i.amount.toFixed(2)}`,
      });
      currentY += 18;
    });

    doc.y = currentY + 25;

    // Draw Expenses Section
    doc.fillColor('#0f172a').fontSize(14).text('Expense Details', 50, doc.y);
    doc.moveDown(0.5);

    const expenseCols = [
      { label: 'Date', x: 50, w: 80, align: 'left', field: 'date' },
      { label: 'Category', x: 140, w: 100, align: 'left', field: 'category' },
      { label: 'Payment Method', x: 250, w: 100, align: 'left', field: 'payment' },
      { label: 'Description', x: 360, w: 110, align: 'left', field: 'description' },
      { label: 'Amount', x: 480, w: 70, align: 'right', field: 'amount' },
    ];

    currentY = doc.y;
    drawTableHeader(currentY, expenseCols);
    currentY += 22;

    expenses.forEach((e) => {
      if (currentY > 700) {
        doc.addPage();
        currentY = 50;
        drawTableHeader(currentY, expenseCols);
        currentY += 22;
      }
      drawTableRow(currentY, expenseCols, {
        date: e.date.toISOString().split('T')[0],
        category: e.category,
        payment: e.paymentMethod,
        description: e.description || '—',
        amount: `-₹${e.amount.toFixed(2)}`,
      });
      currentY += 18;
    });

    doc.end();
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

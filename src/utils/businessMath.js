/**
 * Modul Utilitas Matematika Bisnis (Terpisah & Presisi Tinggi)
 * Menangani konversi satuan, kalkulasi HPP resep, Weighted Average Cost,
 * validasi sisa porsi dari stok bahan, dan agregasi laporan laba rugi.
 */

export function formatRupiah(amount) {
  const num = Math.round(Number(amount) || 0);
  const absFormatted = new Intl.NumberFormat('id-ID').format(Math.abs(num));
  return num < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

export function formatUnitCost(amount) {
  const num = Number(amount) || 0;
  if (num === 0) return 'Rp 0';
  if (num >= 100) return `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(num)}`;
  return `Rp ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(num)}`;
}

export function formatNumber(num, decimals = 2) {
  const n = Number(num) || 0;
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: decimals
  }).format(n);
}

/**
 * Mengembalikan faktor konversi otomatis atau manual dari satuan beli ke satuan pakai
 */
export function getConversionFactor(buyUnit, useUnit, customPackContent = 1) {
  if (buyUnit === useUnit) return 1;
  if (buyUnit === 'kg' && useUnit === 'gram') return 1000;
  if (buyUnit === 'ons' && useUnit === 'gram') return 100;
  if (buyUnit === 'liter' && useUnit === 'ml') return 1000;
  if (buyUnit === 'lusin' && useUnit === 'pcs') return 12;
  const parsed = Number(customPackContent);
  return parsed > 0 ? parsed : 1;
}

/**
 * Menghitung harga per satuan pakai (gram/ml/pcs) dengan presisi tinggi
 */
export function calcUnitCost(buyPrice, conversionFactor) {
  const price = Number(buyPrice) || 0;
  const factor = Number(conversionFactor) || 1;
  if (factor <= 0) return 0;
  return price / factor;
}

/**
 * Menghitung rincian HPP resep produk
 */
export function calcProductHPP(product, ingredientsMap) {
  const recipe = Array.isArray(product?.recipe) ? product.recipe : [];
  let materialCost = 0;

  for (const item of recipe) {
    const ing = ingredientsMap[item.ingredientId];
    if (!ing) continue;
    const unitCost = Number(ing.unitCost ?? calcUnitCost(ing.buyPrice, ing.conversionFactor)) || 0;
    const qty = Number(item.qty) || 0;
    materialCost += unitCost * qty;
  }

  const overheadCost = Number(product?.overheadCost) || 0;
  const totalHpp = materialCost + overheadCost;
  const sellPrice = Number(product?.sellPrice) || 0;
  const grossProfit = sellPrice - totalHpp;
  const marginPercent = sellPrice > 0 ? (grossProfit / sellPrice) * 100 : 0;

  return {
    materialCost,
    overheadCost,
    totalHpp,
    grossProfit,
    marginPercent
  };
}

/**
 * Menghitung rekomendasi harga jual berdasarkan target margin (%)
 * Rumus: Harga Jual = HPP / (1 - targetMargin)
 */
export function calcRecommendedPrice(totalHpp, targetMarginPercent) {
  const hpp = Number(totalHpp) || 0;
  const margin = Number(targetMarginPercent) / 100;
  if (margin >= 1 || margin <= 0) return Math.ceil(hpp);
  const rawPrice = hpp / (1 - margin);
  // Bulatkan ke ratusan terdekat agar rapi di kasir
  return Math.ceil(rawPrice / 100) * 100;
}

/**
 * Menghitung estimasi sisa porsi maksimal dari stok bahan baku saat ini
 * Mengambil nilai minimum dari floor(stokBahan / takaranResep)
 */
export function calcMaxPortions(product, ingredientsMap, cartReservedMap = {}) {
  const recipe = Array.isArray(product?.recipe) ? product.recipe : [];
  if (recipe.length === 0) return 999;

  let minPortions = Infinity;
  for (const item of recipe) {
    const ing = ingredientsMap[item.ingredientId];
    const reqQty = Number(item.qty) || 0;
    if (reqQty <= 0) continue;
    if (!ing) return 0;

    const reserved = Number(cartReservedMap[item.ingredientId]) || 0;
    const availableStock = Math.max(0, (Number(ing.stock) || 0) - reserved);
    const possible = Math.floor(availableStock / reqQty);
    if (possible < minPortions) {
      minPortions = possible;
    }
  }

  return minPortions === Infinity ? 999 : Math.max(0, minPortions);
}

/**
 * Menghitung Weighted Average Cost (HPP Rata-Rata Tertimbang) saat Restock
 */
export function calcWeightedAverageRestock({
  currentStock,
  currentUnitCost,
  buyQty,
  buyPricePerUnit,
  conversionFactor
}) {
  const oldStock = Math.max(0, Number(currentStock) || 0);
  const oldCost = Math.max(0, Number(currentUnitCost) || 0);
  const qty = Math.max(0, Number(buyQty) || 0);
  const price = Math.max(0, Number(buyPricePerUnit) || 0);
  const factor = Math.max(0.0001, Number(conversionFactor) || 1);

  const addedUseQty = qty * factor;
  const incomingUnitCost = price / factor;
  const totalNewStock = oldStock + addedUseQty;

  if (totalNewStock <= 0) {
    return {
      addedUseQty,
      incomingUnitCost,
      newUnitCost: incomingUnitCost,
      newStock: 0,
      totalSpend: qty * price
    };
  }

  const newUnitCost =
    (oldStock * oldCost + addedUseQty * incomingUnitCost) / totalNewStock;

  return {
    addedUseQty,
    incomingUnitCost,
    newUnitCost,
    newStock: totalNewStock,
    totalSpend: qty * price
  };
}

/**
 * Agregasi Laporan Keuangan (Omzet, HPP, Laba Kotor, Pengeluaran, Laba Bersih)
 */
export function aggregateFinancialReport(transactions, expenses, startDateStr, endDateStr) {
  const start = new Date(startDateStr + 'T00:00:00');
  const end = new Date(endDateStr + 'T23:59:59');

  const filteredTx = transactions.filter((t) => {
    const d = new Date(t.createdAt);
    return d >= start && d <= end;
  });

  const filteredExp = expenses.filter((e) => {
    const d = new Date((e.expenseDate || e.createdAt.slice(0, 10)) + 'T12:00:00');
    return d >= start && d <= end;
  });

  let totalOmzet = 0;
  let totalHpp = 0;
  const paymentSummary = {
    Tunai: { count: 0, total: 0 },
    QRIS: { count: 0, total: 0 },
    'Transfer Bank': { count: 0, total: 0 }
  };
  const productPerfMap = {};
  const dailyMap = {};

  for (const tx of filteredTx) {
    const txTotal = Number(tx.total) || 0;
    const txHpp = Number(tx.totalHpp) || 0;
    totalOmzet += txTotal;
    totalHpp += txHpp;

    const method = tx.paymentMethod || 'Tunai';
    if (!paymentSummary[method]) paymentSummary[method] = { count: 0, total: 0 };
    paymentSummary[method].count += 1;
    paymentSummary[method].total += txTotal;

    const dayKey = new Date(tx.createdAt).toISOString().slice(0, 10);
    if (!dailyMap[dayKey]) dailyMap[dayKey] = { date: dayKey, omzet: 0, hpp: 0, expenses: 0 };
    dailyMap[dayKey].omzet += txTotal;
    dailyMap[dayKey].hpp += txHpp;

    for (const item of tx.items || []) {
      const pid = item.productId || item.name;
      if (!productPerfMap[pid]) {
        productPerfMap[pid] = {
          productId: pid,
          name: item.name,
          qtySold: 0,
          revenue: 0,
          totalHpp: 0,
          profit: 0
        };
      }
      const qty = Number(item.qty) || 0;
      const lineRev = (Number(item.price) || 0) * qty;
      const lineHpp = (Number(item.hppSnapshot) || 0) * qty;
      productPerfMap[pid].qtySold += qty;
      productPerfMap[pid].revenue += lineRev;
      productPerfMap[pid].totalHpp += lineHpp;
      productPerfMap[pid].profit += lineRev - lineHpp;
    }
  }

  let totalExpenses = 0;
  for (const exp of filteredExp) {
    const amt = Number(exp.amount) || 0;
    totalExpenses += amt;
    const dayKey = (exp.expenseDate || exp.createdAt.slice(0, 10));
    if (!dailyMap[dayKey]) dailyMap[dayKey] = { date: dayKey, omzet: 0, hpp: 0, expenses: 0 };
    dailyMap[dayKey].expenses += amt;
  }

  const grossProfit = totalOmzet - totalHpp;
  const netProfit = grossProfit - totalExpenses;

  const dailyTrend = Object.values(dailyMap)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({
      ...d,
      netProfit: d.omzet - d.hpp - d.expenses
    }));

  return {
    totalOmzet,
    totalHpp,
    grossProfit,
    totalExpenses,
    netProfit,
    transactionCount: filteredTx.length,
    paymentSummary,
    productPerformance: Object.values(productPerfMap),
    dailyTrend,
    filteredTx,
    filteredExp
  };
}

/**
 * Membuat konten CSV untuk ekspor laporan penjualan & laba rugi
 */
export function buildReportCSV(report, startDateStr, endDateStr) {
  const lines = [
    `Laporan Penjualan & Laba Rugi;Periode ${startDateStr} s/d ${endDateStr}`,
    '',
    'RINGKASAN KEUANGAN;NILAI (Rp)',
    `Total Omzet;${Math.round(report.totalOmzet)}`,
    `Total HPP Terjual;${Math.round(report.totalHpp)}`,
    `Laba Kotor;${Math.round(report.grossProfit)}`,
    `Total Pengeluaran Operasional;${Math.round(report.totalExpenses)}`,
    `Laba Bersih;${Math.round(report.netProfit)}`,
    '',
    'NO INVOICE;TANGGAL;KASIR;METODE;SUBTOTAL;DISKON;BIAYA TAMBAHAN;TOTAL OMZET;TOTAL HPP;LABA KOTOR'
  ];

  for (const tx of report.filteredTx) {
    lines.push(
      [
        tx.invoiceNo,
        new Date(tx.createdAt).toLocaleString('id-ID'),
        tx.cashierName || 'Admin',
        tx.paymentMethod,
        Math.round(tx.subtotal),
        Math.round(tx.discountAmount || 0),
        Math.round(tx.extraFee || 0),
        Math.round(tx.total),
        Math.round(tx.totalHpp),
        Math.round(tx.grossProfit)
      ].join(';')
    );
  }

  return '\uFEFF' + lines.join('\n');
}

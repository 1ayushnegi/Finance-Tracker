const balance = document.getElementById('balance');
const money_plus = document.getElementById('income');
const money_minus = document.getElementById('expense');
const list = document.getElementById('list');
const form = document.getElementById('form');
const text = document.getElementById('text');
const amount = document.getElementById('amount');
const type = document.getElementById('type');
const category = document.getElementById('category');
const dateInput = document.getElementById('date');
const filterCategory = document.getElementById('filterCategory');
const exportBtn = document.getElementById('exportBtn');
const importInput = document.getElementById('importInput');
const exportMonthSelect = document.getElementById('exportMonth');

// Retrieve transactions from local storage
let transactions = JSON.parse(localStorage.getItem('data')) || [];

let expenseChartInstance = null;
let categoryPieChartInstance = null;
let monthlyBarChartInstance = null;

// Initialize Date input to today
document.addEventListener('DOMContentLoaded', () => {
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
});

// Add transaction
function addTransaction(e) {
    e.preventDefault();

    if (text.value.trim() === '' || amount.value.trim() === '' || dateInput.value.trim() === '') {
        alert('Please add description, amount, and date');
        return;
    }

    const transactionAmount = +amount.value;

    const transaction = {
        id: generateID(),
        note: text.value, // Updated from text to note based on user request
        amount: transactionAmount, // Storing positive amount as requested
        type: type.value,
        category: category.value,
        date: dateInput.value
    };

    transactions.push(transaction);

    updateLocalStorage();
    init();

    // Reset specific form fields
    text.value = '';
    amount.value = '';
}

// Generate random ID
function generateID() {
    return Math.floor(Math.random() * 100000000);
}

// Add transactions to DOM list
function addTransactionDOM(transaction) {
    const sign = transaction.type === 'income' ? '+' : '-';
    const item = document.createElement('li');

    item.classList.add(transaction.type === 'income' ? 'plus' : 'minus');

    const formattedDate = new Date(transaction.date).toLocaleDateString('en-IN', {
        year: 'numeric', month: 'short', day: 'numeric'
    });

    item.innerHTML = `
        <div class="transaction-info">
            <strong>${transaction.note}</strong>
            <small>
                <span class="badge"><i class="fas fa-tag"></i> ${transaction.category}</span>
                <span><i class="far fa-calendar-alt"></i> ${formattedDate}</span>
            </small>
        </div>
        <span class="transaction-amount">${sign}₹${Math.abs(transaction.amount).toFixed(2)}</span>
        <button class="delete-btn" onclick="removeTransaction(${transaction.id})" title="Delete"><i class="fas fa-trash"></i></button>
    `;

    list.appendChild(item);
}

// Update the balance, income and expense
function updateValues() {
    let income = 0;
    let expense = 0;

    transactions.forEach(t => {
        if(t.type === 'income') {
            income += t.amount;
        } else {
            expense += t.amount;
        }
    });

    let total = income - expense;

    balance.innerText = `₹${total.toFixed(2)}`;
    money_plus.innerText = `+₹${income.toFixed(2)}`;
    money_minus.innerText = `-₹${expense.toFixed(2)}`;
}

// Remove transaction by ID
function removeTransaction(id) {
    if(confirm('Are you sure you want to delete this transaction?')) {
        const index = transactions.findIndex(transaction => transaction.id === id);
        if (index !== -1) {
            transactions.splice(index, 1);
            updateLocalStorage();
            init();
        }
    }
}

// Update local storage transactions
function updateLocalStorage() {
    localStorage.setItem('data', JSON.stringify(transactions));
}

// Filter transactions
function filterTransactions() {
    const filterValue = filterCategory.value;
    list.innerHTML = '';
    
    const filteredTransactions = filterValue === 'All' 
        ? transactions 
        : transactions.filter(t => t.category === filterValue);
        
    if (filteredTransactions.length === 0) {
        list.innerHTML = '<li class="empty-msg">No transactions found.</li>';
    } else {
        // Sort by date descending (newest first)
        filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
        filteredTransactions.forEach(addTransactionDOM);
    }
}

// Neon colors for charts
const chartColors = [
    '#ff3366', // Neon Pink
    '#00ff88', // Neon Green
    '#0ea5e9', // Neon Blue
    '#facc15', // Neon Yellow
    '#a855f7', // Neon Purple
    '#fb923c'  // Neon Orange
];

const chartConfig = {
    color: '#94a3b8',
    gridColor: '#334155'
};

// Update Chart
function updateChart() {
    const expenseTransactions = transactions.filter(t => t.type === 'expense');
    
    const categoryTotals = {};
    expenseTransactions.forEach(t => {
        // Amount is negative for expense, so we use Math.abs
        const absAmount = Math.abs(t.amount);
        if(categoryTotals[t.category]) {
            categoryTotals[t.category] += absAmount;
        } else {
            categoryTotals[t.category] = absAmount;
        }
    });

    const ctx = document.getElementById('expenseChart').getContext('2d');
    
    if(expenseChartInstance) {
        expenseChartInstance.destroy();
    }

    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);

    // If no expenses, show an empty grey chart
    const hasData = labels.length > 0;

    expenseChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: hasData ? labels : ['No Expenses Yet'],
            datasets: [{
                data: hasData ? data : [1],
                backgroundColor: hasData ? chartColors : ['#334155'],
                borderWidth: 2,
                borderColor: '#1e293b'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            color: chartConfig.color,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: chartConfig.color }
                },
                title: {
                    display: true,
                    text: 'Expense Distribution',
                    color: chartConfig.color,
                    font: {
                        size: 16
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            if(!hasData) return 'No data';
                            let label = context.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed !== null) {
                                label += '₹' + context.parsed.toFixed(2);
                            }
                            return label;
                        }
                    }
                }
            }
        }
    });
}

// Update Reports (Pie & Bar charts)
function updateReports() {
    const expenseTransactions = transactions.filter(t => t.type === 'expense');
    
    // 1. Category-wise Pie Chart
    const categoryTotals = {};
    expenseTransactions.forEach(t => {
        const absAmount = Math.abs(t.amount);
        categoryTotals[t.category] = (categoryTotals[t.category] || 0) + absAmount;
    });

    const pieCtx = document.getElementById('categoryPieChart').getContext('2d');
    if(categoryPieChartInstance) {
        categoryPieChartInstance.destroy();
    }

    const pieLabels = Object.keys(categoryTotals);
    const pieData = Object.values(categoryTotals);
    const hasPieData = pieLabels.length > 0;

    categoryPieChartInstance = new Chart(pieCtx, {
        type: 'pie',
        data: {
            labels: hasPieData ? pieLabels : ['No Expenses Yet'],
            datasets: [{
                data: hasPieData ? pieData : [1],
                backgroundColor: hasPieData ? chartColors : ['#334155'],
                borderWidth: 2,
                borderColor: '#1e293b'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            color: chartConfig.color,
            plugins: {
                legend: { position: 'bottom', labels: { color: chartConfig.color } },
                title: { display: true, text: 'Category-wise Expense', color: chartConfig.color, font: { size: 16 } }
            }
        }
    });

    // 2. Monthly Bar Chart
    const monthlyTotals = {};
    expenseTransactions.forEach(t => {
        const dateObj = new Date(t.date);
        const monthYear = dateObj.toLocaleString('en-US', { month: 'short', year: 'numeric' });
        const absAmount = Math.abs(t.amount);
        monthlyTotals[monthYear] = (monthlyTotals[monthYear] || 0) + absAmount;
    });

    const sortedMonths = Object.keys(monthlyTotals).sort((a, b) => new Date(a) - new Date(b));
    const barData = sortedMonths.map(month => monthlyTotals[month]);
    const hasBarData = sortedMonths.length > 0;

    const barCtx = document.getElementById('monthlyBarChart').getContext('2d');
    if(monthlyBarChartInstance) {
        monthlyBarChartInstance.destroy();
    }

    monthlyBarChartInstance = new Chart(barCtx, {
        type: 'bar',
        data: {
            labels: hasBarData ? sortedMonths : ['No Expenses Yet'],
            datasets: [{
                label: 'Expense (₹)',
                data: hasBarData ? barData : [0],
                backgroundColor: hasBarData ? '#0ea5e9' : '#334155',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            color: chartConfig.color,
            plugins: {
                legend: { display: false },
                title: { display: true, text: 'Monthly Expense', color: chartConfig.color, font: { size: 16 } }
            },
            scales: {
                y: { 
                    beginAtZero: true,
                    grid: { color: chartConfig.gridColor },
                    ticks: { color: chartConfig.color }
                },
                x: {
                    grid: { color: chartConfig.gridColor },
                    ticks: { color: chartConfig.color }
                }
            }
        }
    });
}

// Populate Export Months Dropdown
function populateExportMonths() {
    // Keep the "All Months" option
    exportMonthSelect.innerHTML = '<option value="All">All Months</option>';

    const months = new Set();
    transactions.forEach(t => {
        const dateObj = new Date(t.date);
        const monthYear = dateObj.toLocaleString('en-US', { month: 'short', year: 'numeric' });
        months.add(monthYear);
    });

    // Sort months chronologically
    const sortedMonths = Array.from(months).sort((a, b) => new Date(a) - new Date(b));

    sortedMonths.forEach(month => {
        const option = document.createElement('option');
        option.value = month;
        option.innerText = month;
        exportMonthSelect.appendChild(option);
    });
}

// Init app
function init() {
    filterTransactions(); 
    updateValues();
    updateChart();
    updateReports();
    populateExportMonths();
}

// Export Data to JSON File
function exportData() {
    if (transactions.length === 0) {
        alert('No data to export.');
        return;
    }

    const selectedMonth = exportMonthSelect.value;
    let dataToExport = transactions;
    let filename = "expense_manager_all_data.json";

    if (selectedMonth !== "All") {
        dataToExport = transactions.filter(t => {
            const dateObj = new Date(t.date);
            const monthYear = dateObj.toLocaleString('en-US', { month: 'short', year: 'numeric' });
            return monthYear === selectedMonth;
        });
        
        if(dataToExport.length === 0) {
            alert(`No data found for ${selectedMonth}.`);
            return;
        }

        // Format filename: "expense_manager_Jan_2024.json"
        const formattedMonth = selectedMonth.replace(' ', '_');
        filename = `expense_manager_${formattedMonth}.json`;
    }

    const dataStr = JSON.stringify(dataToExport, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Import Data from JSON File
function importData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedData = JSON.parse(e.target.result);
            if (Array.isArray(importedData)) {
                transactions = importedData;
                updateLocalStorage();
                init();
                alert('Data successfully imported!');
            } else {
                alert('Invalid data format. Please upload a valid JSON array.');
            }
        } catch (error) {
            alert('Error reading the JSON file. It might be corrupted.');
        }
    };
    reader.readAsText(file);
    
    // Reset the input so the same file can be selected again if needed
    event.target.value = '';
}

// Event listeners
form.addEventListener('submit', addTransaction);
filterCategory.addEventListener('change', filterTransactions);
exportBtn.addEventListener('click', exportData);
importInput.addEventListener('change', importData);

// ==================== AI FINANCE ADVISOR ====================

// Smart Tips Array (Expanded)
const smartTips = [
    "Cook at home to save money",
    "Track daily expenses",
    "Avoid impulse buying",
    "Use public transport",
    "Set aside 20% of income for savings",
    "Review subscriptions monthly",
    "Use cashback and reward apps",
    "Plan meals for the week ahead",
    "Avoid eating out frequently",
    "Use comparison apps before shopping",
    "Set financial goals for the year",
    "Review your insurance policies",
    "Automate your savings transfers",
    "Keep an emergency fund for emergencies",
    "Review your expenses weekly",
    "Use the 50-30-20 budget rule",
    "Cancel unused memberships",
    "Buy groceries with a list",
    "Use cashback credit cards wisely",
    "Set price alerts for big purchases",
    "Avoid shopping when emotional",
    "Wait 24 hours before big purchases",
    "Use reusable items to save long-term",
    "Bundle insurance policies",
    "Negotiate bills with service providers",
    "Use energy-efficient appliances",
    "Take advantage of employee benefits",
    "Start a side hustle for extra income",
    "Invest in financial literacy",
    "Review credit card statements monthly",
    "Use discount codes and coupons",
    "Plan vacations during off-season",
    "Avoid brand name products when generic works",
    "Sell unused items online",
    "Use library instead of buying books",
    "Make your own coffee at home",
    "Use free fitness apps for workout",
    "Take advantage of free entertainment",
    "Batch cooking to save time and money",
    "Use price per unit when shopping",
    "Buy in bulk for essentials",
    "Track net worth monthly"
];

// Calculate Financial Health Score
function calculateHealthScore() {
    let score = 100;
    let income = 0;
    let expense = 0;
    let categoryExpenses = {};

    transactions.forEach(t => {
        if (t.type === 'income') {
            income += t.amount;
        } else {
            expense += t.amount;
            categoryExpenses[t.category] = (categoryExpenses[t.category] || 0) + t.amount;
        }
    });

    const total = income - expense;
    const expenseRatio = income > 0 ? (expense / income) * 100 : 0;

    // Deduct for high food expense (>40% of total expense)
    const foodExpense = categoryExpenses['Food'] || 0;
    const totalExpense = expense;
    if (totalExpense > 0 && (foodExpense / totalExpense) > 0.4) {
        score -= 20;
    }

    // Deduct for negative savings
    if (total < 0) {
        score -= 30;
    }

    // Deduct for high expense ratio (>80% of income)
    if (expenseRatio > 80) {
        score -= 20;
    }

    // Deduct for overspending (expense > income)
    if (expense > income && income > 0) {
        score -= 30;
    }

    // Ensure score is between 0 and 100
    score = Math.max(0, Math.min(100, score));

    return { score, income, expense, total, categoryExpenses };
}

// Update Health Score Display
function updateHealthScore() {
    const { score, total } = calculateHealthScore();
    const scoreElement = document.getElementById('healthScore');
    const messageElement = document.getElementById('scoreMessage');

    if (transactions.length === 0) {
        scoreElement.innerText = '--';
        messageElement.innerText = 'Add transactions to calculate your score';
        return;
    }

    scoreElement.innerText = score;

    // Update message based on score
    if (score >= 80) {
        messageElement.innerText = 'Excellent! Your finances are healthy';
        scoreElement.style.color = '#00ff88';
    } else if (score >= 60) {
        messageElement.innerText = 'Good! Keep up the good work';
        scoreElement.style.color = '#facc15';
    } else if (score >= 40) {
        messageElement.innerText = 'Fair! Room for improvement';
        scoreElement.style.color = '#fb923c';
    } else {
        messageElement.innerText = 'Needs attention! Take action';
        scoreElement.style.color = '#ff3366';
    }
}

// Generate AI Suggestions (Data-Driven & Relevant)
function generateAISuggestions() {
    const suggestionsList = document.getElementById('aiSuggestions');
    const { income, expense, total, categoryExpenses } = calculateHealthScore();

    if (transactions.length === 0) {
        suggestionsList.innerHTML = '<li class="empty-msg">Add transactions to get personalized suggestions</li>';
        return;
    }

    const suggestions = [];
    const totalExpense = expense;

    // Get current month data only for relevant suggestions
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    const currentMonthTransactions = transactions.filter(t => t.date.startsWith(currentMonth));
    
    const currentMonthIncome = currentMonthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const currentMonthExpense = currentMonthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const currentMonthTotal = currentMonthIncome - currentMonthExpense;
    
    const currentMonthCategoryExpenses = {};
    currentMonthTransactions.filter(t => t.type === 'expense').forEach(t => {
        currentMonthCategoryExpenses[t.category] = (currentMonthCategoryExpenses[t.category] || 0) + t.amount;
    });

    // ==================== Current Month Analysis ====================
    
    // Current month savings status
    if (currentMonthTotal < 0) {
        suggestions.push(`You overspent this month by Rs.${Math.abs(Math.floor(currentMonthTotal))}. Cut back on non-essentials!`);
    } else if (currentMonthTotal > 0) {
        const savingsRate = Math.floor((currentMonthTotal / currentMonthIncome) * 100) || 0;
        if (savingsRate >= 20) {
            suggestions.push(`Great! You saved ${savingsRate}% this month (Rs.${Math.floor(currentMonthTotal).toLocaleString()})`);
        } else if (savingsRate > 0) {
            suggestions.push(`You saved Rs.${Math.floor(currentMonthTotal).toLocaleString()} this month. Aim for 20%!`);
        }
    }

    // Current month expense ratio
    if (currentMonthIncome > 0) {
        const expenseRatio = Math.floor((currentMonthExpense / currentMonthIncome) * 100);
        if (expenseRatio > 90) {
            suggestions.push(`Warning: You've used ${expenseRatio}% of income this month!`);
        } else if (expenseRatio > 80) {
            suggestions.push(`High spending: ${expenseRatio}% of income used. Limit non-essentials.`);
        }
    }

    // ==================== Category Analysis (Current Month) ====================
    
    // Food analysis
    const currentFood = currentMonthCategoryExpenses['Food'] || 0;
    if (currentMonthExpense > 0 && (currentFood / currentMonthExpense) > 0.4) {
        suggestions.push(`Food: ${Math.floor((currentFood/currentMonthExpense)*100)}% of expenses - Too much on dining!`);
    } else if (currentFood > 0 && currentMonthExpense > 0 && (currentFood / currentMonthExpense) > 0.25) {
        suggestions.push(`Food spending is ${Math.floor((currentFood/currentMonthExpense)*100)}% - Moderate. Cook more at home!`);
    }

    // Travel analysis
    const currentTravel = currentMonthCategoryExpenses['Travel'] || 0;
    if (currentTravel > 1500) {
        suggestions.push(`Travel: Rs.${Math.floor(currentTravel)} this month - Consider public transport!`);
    }

    // Shopping analysis
    const currentShopping = currentMonthCategoryExpenses['Shopping'] || 0;
    if (currentMonthExpense > 0 && (currentShopping / currentMonthExpense) > 0.3) {
        suggestions.push(`Shopping: ${Math.floor((currentShopping/currentMonthExpense)*100)}% of expenses - Avoid impulse buys!`);
    }

    // Bills analysis
    const currentBills = currentMonthCategoryExpenses['Bills'] || 0;
    if (currentBills > 2000) {
        suggestions.push(`Bills: Rs.${Math.floor(currentBills)} - Look for cheaper plans!`);
    }

    // ==================== Historical Trend Analysis ====================
    
    const monthlyExpenses = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
        const month = t.date.substring(0, 7);
        monthlyExpenses[month] = (monthlyExpenses[month] || 0) + t.amount;
    });

    const months = Object.keys(monthlyExpenses).sort();
    
    // Month-over-month trend
    if (months.length >= 2) {
        const lastMonth = months[months.length - 1];
        const prevMonth = months[months.length - 2];
        const change = ((monthlyExpenses[lastMonth] - monthlyExpenses[prevMonth]) / monthlyExpenses[prevMonth] * 100).toFixed(0);
        
        if (Math.abs(change) > 10) {
            if (change > 0) {
                suggestions.push(`Spending up ${change}% vs last month`);
            } else {
                suggestions.push(`Spending down ${Math.abs(change)}% vs last month - Keep it up!`);
            }
        }
    }

    // 3-month average for prediction context
    if (months.length >= 3) {
        const recentMonths = months.slice(-3);
        const avg3Month = (monthlyExpenses[recentMonths[0]] + monthlyExpenses[recentMonths[1]] + monthlyExpenses[recentMonths[2]]) / 3;
        const lastMonthExpense = monthlyExpenses[recentMonths[2]];
        
        if (lastMonthExpense > avg3Month * 1.15) {
            suggestions.push(`This month is higher than your 3-month average`);
        }
    }

    // ==================== Spending Pattern Analysis ====================
    
    // Recent transactions (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentExpenses = transactions.filter(t => 
        t.type === 'expense' && new Date(t.date) >= thirtyDaysAgo
    );
    
    if (recentExpenses.length > 0) {
        const avgRecent = recentExpenses.reduce((sum, t) => sum + t.amount, 0) / recentExpenses.length;
        if (avgRecent > 1500) {
            suggestions.push(`Avg recent expense: Rs.${Math.floor(avgRecent)} - Consider cheaper alternatives`);
        }
    }

    // Top spending category
    let topCategory = '';
    let topAmount = 0;
    for (const [cat, amt] of Object.entries(currentMonthCategoryExpenses)) {
        if (amt > topAmount) {
            topAmount = amt;
            topCategory = cat;
        }
    }
    if (topCategory && currentMonthExpense > 0) {
        const topPercent = Math.floor((topAmount / currentMonthExpense) * 100);
        if (topPercent > 40) {
            suggestions.push(`Top expense: ${topCategory} (${topPercent}%) - Review this category`);
        }
    }

    // ==================== Actionable Recommendations ====================
    
    // Budget suggestion based on average
    if (months.length >= 2) {
        const values = Object.values(monthlyExpenses);
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        const suggestedBudget = Math.floor(avg * 0.9);
        suggestions.push(`Suggested budget for next month: Rs.${suggestedBudget.toLocaleString()}`);
    }

    // If no relevant suggestions, show positive feedback
    if (suggestions.length === 0) {
        suggestions.push("Your finances look balanced! Keep tracking.");
    }

    // Limit to top 6 most relevant suggestions
    const topSuggestions = suggestions.slice(0, 6);

    // Display suggestions
    suggestionsList.innerHTML = topSuggestions.map(s => `<li>${s}</li>`).join('');
}

// Predict Next Month Expense
function predictNextMonthExpense() {
    const predictedElement = document.getElementById('predictedExpense');
    const noteElement = document.getElementById('predictionNote');

    if (transactions.length < 2) {
        predictedElement.innerText = '₹--';
        noteElement.innerText = 'Add more transactions for prediction';
        return;
    }

    // Get monthly expenses
    const monthlyExpenses = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
        const month = t.date.substring(0, 7);
        monthlyExpenses[month] = (monthlyExpenses[month] || 0) + t.amount;
    });

    const months = Object.keys(monthlyExpenses);
    if (months.length < 2) {
        predictedElement.innerText = '₹--';
        noteElement.innerText = 'Need at least 2 months of data';
        return;
    }

    // Calculate average
    const values = Object.values(monthlyExpenses);
    const total = values.reduce((sum, val) => sum + val, 0);
    const average = total / values.length;

    // Add trend adjustment
    let prediction = average;
    if (months.length >= 2) {
        const lastMonth = months[months.length - 1];
        const prevMonth = months[months.length - 2];
        const trend = (monthlyExpenses[lastMonth] - monthlyExpenses[prevMonth]) / monthlyExpenses[prevMonth];
        prediction = average * (1 + trend * 0.5); // Dampened trend
    }

    predictedElement.innerText = '₹' + Math.floor(prediction).toLocaleString('en-IN');
    noteElement.innerText = 'Based on your spending patterns';
}

// Show Random Tip
function showRandomTip() {
    const tipElement = document.getElementById('randomTip');
    
    if (transactions.length === 0) {
        tipElement.innerText = 'Add transactions to get smart tips';
        return;
    }

    const randomTip = smartTips[Math.floor(Math.random() * smartTips.length)];
    tipElement.innerText = randomTip;
}

// Update New Tip Button
document.getElementById('newTipBtn').addEventListener('click', showRandomTip);

// Main AI Advisor Update Function
function updateAIAdvisor() {
    updateHealthScore();
    generateAISuggestions();
    predictNextMonthExpense();
    showRandomTip();
}

// Init app
function init() {
    filterTransactions(); 
    updateValues();
    updateChart();
    updateReports();
    populateExportMonths();
    updateAIAdvisor();
}
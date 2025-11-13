// 日報データを管理するオブジェクト
let reportData = {
    reports: [],
    tasks: {},
    issues: []
};

// 日報ファイルのリスト（outputフォルダ内の日報ファイル）
const reportFiles = [
    'output/2025-11-06.md',
    'output/2025-11-07.md',
    'output/2025-11-08.md',
    'output/2025-11-09.md',
    'output/2025-11-10.md',
    'output/2025-11-11.md',
    'output/2025-11-12.md',
    'output/2025-11-13.md'
];

// 日報を読み込む
async function loadReports() {
    const loadingEl = document.getElementById('loading');
    const errorEl = document.getElementById('error');
    const dashboardEl = document.getElementById('dashboard');
    const loadBtn = document.getElementById('loadReports');
    const exportBtn = document.getElementById('exportData');

    loadingEl.classList.remove('hidden');
    errorEl.classList.add('hidden');
    dashboardEl.classList.add('hidden');
    loadBtn.disabled = true;

    try {
        reportData = {
            reports: [],
            tasks: {},
            issues: []
        };

        // 各日報ファイルを読み込む
        for (const file of reportFiles) {
            try {
                const response = await fetch(file);
                if (!response.ok) {
                    console.warn(`ファイル ${file} が見つかりません`);
                    continue;
                }
                const text = await response.text();
                const report = parseReport(text, file);
                if (report) {
                    reportData.reports.push(report);
                }
            } catch (err) {
                console.warn(`ファイル ${file} の読み込みに失敗:`, err);
            }
        }

        if (reportData.reports.length === 0) {
            throw new Error('日報ファイルが見つかりませんでした');
        }

        // データを分析
        analyzeData();
        
        // ダッシュボードを表示
        displayDashboard();
        
        loadingEl.classList.add('hidden');
        dashboardEl.classList.remove('hidden');
        exportBtn.disabled = false;
    } catch (error) {
        loadingEl.classList.add('hidden');
        errorEl.textContent = `エラー: ${error.message}`;
        errorEl.classList.remove('hidden');
    } finally {
        loadBtn.disabled = false;
    }
}

// 日報テキストをパース
function parseReport(text, filename) {
    const lines = text.split('\n');
    const report = {
        date: '',
        tasks: [],
        completedTasks: [],
        plannedTasks: [],
        issues: [],
        filename: filename
    };

    let currentSection = '';
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        // 日付を取得
        if (line.startsWith('## 日付')) {
            if (i + 1 < lines.length) {
                report.date = lines[i + 1].trim();
            }
        }
        
        // セクションを識別
        if (line.startsWith('## 作業内容')) {
            currentSection = 'tasks';
        } else if (line.startsWith('## 本日の進捗・結果')) {
            currentSection = 'completed';
        } else if (line.startsWith('## 明日の作業予定')) {
            currentSection = 'planned';
        } else if (line.startsWith('## 課題・改善点')) {
            currentSection = 'issues';
        }
        
        // タスクを抽出（**太字**で始まる行）
        if (line.startsWith('- **') && line.includes('**:')) {
            const match = line.match(/- \*\*(.+?)\*\*: (.+)/);
            if (match) {
                const taskName = match[1].trim();
                const taskDesc = match[2].trim();
                
                if (currentSection === 'tasks') {
                    report.tasks.push({ name: taskName, description: taskDesc });
                } else if (currentSection === 'completed') {
                    report.completedTasks.push({ name: taskName, description: taskDesc });
                } else if (currentSection === 'planned') {
                    report.plannedTasks.push({ name: taskName, description: taskDesc });
                }
            }
        }
        
        // 課題を抽出
        if (currentSection === 'issues' && line.startsWith('- ') && !line.startsWith('- **')) {
            const issue = line.replace(/^-\s*/, '').trim();
            if (issue && issue !== '特になし' && issue !== '特記事項なし') {
                report.issues.push(issue);
            }
        }
    }
    
    return report.date ? report : null;
}

// データを分析
function analyzeData() {
    // タスクを集計
    reportData.reports.forEach(report => {
        // 作業内容のタスク
        report.tasks.forEach(task => {
            if (!reportData.tasks[task.name]) {
                reportData.tasks[task.name] = {
                    name: task.name,
                    count: 0,
                    dates: [],
                    descriptions: []
                };
            }
            reportData.tasks[task.name].count++;
            reportData.tasks[task.name].dates.push(report.date);
            reportData.tasks[task.name].descriptions.push(task.description);
        });
        
        // 課題を追加
        report.issues.forEach(issue => {
            reportData.issues.push({
                date: report.date,
                content: issue
            });
        });
    });
}

// ダッシュボードを表示
function displayDashboard() {
    displaySummary();
    displayTaskFrequency();
    displayDailyTasks();
    displayCategoryAnalysis();
    displayTaskList();
    displayIssues();
}

// サマリーを表示
function displaySummary() {
    const totalReports = reportData.reports.length;
    const totalTasks = Object.values(reportData.tasks).reduce((sum, task) => sum + task.count, 0);
    const uniqueTasks = Object.keys(reportData.tasks).length;
    
    const dates = reportData.reports.map(r => r.date).filter(Boolean);
    const dateRange = dates.length > 0 
        ? `${dates[dates.length - 1]} ～ ${dates[0]}`
        : '-';
    
    document.getElementById('totalReports').textContent = totalReports;
    document.getElementById('totalTasks').textContent = totalTasks;
    document.getElementById('uniqueTasks').textContent = uniqueTasks;
    document.getElementById('dateRange').textContent = dateRange;
}

// タスク頻度ランキングを表示
function displayTaskFrequency() {
    const chartEl = document.getElementById('taskFrequencyChart');
    const tasks = Object.values(reportData.tasks)
        .sort((a, b) => b.count - a.count)
        .slice(0, 15);
    
    const maxCount = Math.max(...tasks.map(t => t.count), 1);
    
    chartEl.innerHTML = tasks.map(task => {
        const percentage = (task.count / maxCount) * 100;
        return `
            <div class="chart-item">
                <div class="chart-item-label">${task.name}</div>
                <div class="chart-item-bar-container">
                    <div class="chart-item-bar" style="width: ${percentage}%">
                        ${task.count > 0 ? task.count : ''}
                    </div>
                </div>
                <div class="chart-item-value">${task.count}回</div>
            </div>
        `;
    }).join('');
}

// 日付ごとのタスク数を表示
function displayDailyTasks() {
    const chartEl = document.getElementById('dailyTasksChart');
    const dailyCounts = {};
    
    reportData.reports.forEach(report => {
        if (report.date) {
            dailyCounts[report.date] = report.tasks.length;
        }
    });
    
    const sortedDates = Object.keys(dailyCounts).sort();
    const maxCount = Math.max(...Object.values(dailyCounts), 1);
    
    chartEl.innerHTML = sortedDates.map(date => {
        const count = dailyCounts[date];
        const percentage = (count / maxCount) * 100;
        return `
            <div class="chart-item">
                <div class="chart-item-label">${date}</div>
                <div class="chart-item-bar-container">
                    <div class="chart-item-bar" style="width: ${percentage}%">
                        ${count}
                    </div>
                </div>
                <div class="chart-item-value">${count}個</div>
            </div>
        `;
    }).join('');
}

// カテゴリ別分析を表示
function displayCategoryAnalysis() {
    const chartEl = document.getElementById('categoryChart');
    const categories = {};
    
    Object.values(reportData.tasks).forEach(task => {
        // タスク名からカテゴリを推測
        let category = 'その他';
        
        if (task.name.includes('デイリースタンドアップ') || task.name.includes('スタンドアップ')) {
            category = 'ミーティング';
        } else if (task.name.includes('商談') || task.name.includes('顧客')) {
            category = '営業・商談';
        } else if (task.name.includes('スライド') || task.name.includes('資料') || task.name.includes('提案')) {
            category = '資料作成';
        } else if (task.name.includes('実装') || task.name.includes('開発') || task.name.includes('コーディング') || task.name.includes('バグ')) {
            category = '開発・実装';
        } else if (task.name.includes('設計') || task.name.includes('計画')) {
            category = '設計・計画';
        } else if (task.name.includes('マーケティング') || task.name.includes('広告') || task.name.includes('クリエイティブ')) {
            category = 'マーケティング';
        } else if (task.name.includes('セミナー') || task.name.includes('講座') || task.name.includes('勉強会')) {
            category = '教育・セミナー';
        } else if (task.name.includes('会場') || task.name.includes('リサーチ')) {
            category = '調査・準備';
        }
        
        if (!categories[category]) {
            categories[category] = 0;
        }
        categories[category] += task.count;
    });
    
    const sortedCategories = Object.entries(categories)
        .sort((a, b) => b[1] - a[1]);
    
    const maxCount = Math.max(...sortedCategories.map(c => c[1]), 1);
    
    chartEl.innerHTML = sortedCategories.map(([category, count]) => {
        const percentage = (count / maxCount) * 100;
        return `
            <div class="chart-item">
                <div class="chart-item-label">${category}</div>
                <div class="chart-item-bar-container">
                    <div class="chart-item-bar" style="width: ${percentage}%">
                        ${count}
                    </div>
                </div>
                <div class="chart-item-value">${count}回</div>
            </div>
        `;
    }).join('');
}

// タスクリストを表示
function displayTaskList() {
    const taskListEl = document.getElementById('taskList');
    const tasks = Object.values(reportData.tasks);
    
    renderTaskList(tasks);
    
    // 検索機能
    document.getElementById('taskSearch').addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const filtered = tasks.filter(task => 
            task.name.toLowerCase().includes(query)
        );
        renderTaskList(filtered);
    });
    
    // ソート機能
    document.getElementById('sortBy').addEventListener('change', (e) => {
        const sortBy = e.target.value;
        let sorted = [...tasks];
        
        if (sortBy === 'frequency') {
            sorted.sort((a, b) => b.count - a.count);
        } else if (sortBy === 'name') {
            sorted.sort((a, b) => a.name.localeCompare(b.name, 'ja'));
        } else if (sortBy === 'recent') {
            sorted.sort((a, b) => {
                const dateA = new Date(a.dates[a.dates.length - 1] || '');
                const dateB = new Date(b.dates[b.dates.length - 1] || '');
                return dateB - dateA;
            });
        }
        
        renderTaskList(sorted);
    });
}

function renderTaskList(tasks) {
    const taskListEl = document.getElementById('taskList');
    
    if (tasks.length === 0) {
        taskListEl.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">タスクが見つかりませんでした</p>';
        return;
    }
    
    taskListEl.innerHTML = tasks.map(task => {
        const uniqueDates = [...new Set(task.dates)].sort().reverse();
        const recentDates = uniqueDates.slice(0, 3);
        const datesText = recentDates.length > 0 
            ? `最近の出現: ${recentDates.join(', ')}${uniqueDates.length > 3 ? ` ...他${uniqueDates.length - 3}日` : ''}`
            : '';
        
        return `
            <div class="task-item">
                <div class="task-item-header">
                    <div class="task-item-name">${task.name}</div>
                    <div class="task-item-meta">
                        <span>出現回数: <strong>${task.count}回</strong></span>
                    </div>
                </div>
                ${datesText ? `<div class="task-item-dates">${datesText}</div>` : ''}
            </div>
        `;
    }).join('');
}

// 課題・改善点を表示
function displayIssues() {
    const issuesEl = document.getElementById('issuesList');
    
    if (reportData.issues.length === 0) {
        issuesEl.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">課題・改善点はありません</p>';
        return;
    }
    
    issuesEl.innerHTML = reportData.issues.map(issue => `
        <div class="issue-item">
            <div class="issue-item-date">${issue.date}</div>
            <div class="issue-item-content">${issue.content}</div>
        </div>
    `).join('');
}

// データをエクスポート
function exportData() {
    const data = {
        summary: {
            totalReports: reportData.reports.length,
            totalTasks: Object.values(reportData.tasks).reduce((sum, task) => sum + task.count, 0),
            uniqueTasks: Object.keys(reportData.tasks).length
        },
        tasks: Object.values(reportData.tasks).map(task => ({
            name: task.name,
            count: task.count,
            dates: task.dates
        })),
        issues: reportData.issues
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `task-analysis-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// イベントリスナー
document.getElementById('loadReports').addEventListener('click', loadReports);
document.getElementById('exportData').addEventListener('click', exportData);

// ページ読み込み時に自動的に日報を読み込む
window.addEventListener('DOMContentLoaded', () => {
    loadReports();
});


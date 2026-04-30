// 灵药 Lingyao - 核心逻辑
let currentLang = 'zh';
let answers = {};
let currentStep = 0;
let questions = [];
let flowType = '';

// 语言切换
document.addEventListener('DOMContentLoaded', () => {
    const langBtn = document.getElementById('langBtn');
    if (langBtn) {
        langBtn.addEventListener('click', toggleLang);
    }
});

function toggleLang() {
    currentLang = currentLang === 'zh' ? 'en' : 'zh';
    document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
    
    // 更新所有带data-zh/data-en的元素
    document.querySelectorAll('[data-zh][data-en]').forEach(el => {
        el.textContent = currentLang === 'zh' ? el.dataset.zh : el.dataset.en;
    });
    
    // 重新渲染当前问题
    if (flowType && questions.length > 0) {
        renderQuestion(currentStep);
    }
}

// 初始化流程
function initFlow(type, qs) {
    flowType = type;
    questions = qs;
    currentStep = 0;
    answers = {};
    renderQuestion(0);
}

// 渲染问题
function renderQuestion(step) {
    const container = document.getElementById('flow');
    if (step >= questions.length) {
        showLoading();
        setTimeout(() => showResult(), 800);
        return;
    }
    
    const q = questions[step];
    const qData = currentLang === 'zh' ? q.zh : q.en;
    
    container.innerHTML = `
        <div class="question-card">
            <div class="progress">
                ${questions.map((_, i) => `
                    <div class="progress-dot ${i <= step ? 'active' : ''}"></div>
                `).join('')}
            </div>
            <h3>${qData.q}</h3>
            <div class="options">
                ${qData.options.map((opt, i) => `
                    <button class="option-btn" onclick="selectOption('${q.id}', ${i})" data-idx="${i}">
                        ${opt}
                    </button>
                `).join('')}
            </div>
        </div>
    `;
}

function selectOption(qid, idx) {
    answers[qid] = idx;
    
    // 视觉反馈
    document.querySelectorAll('.option-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    document.querySelector(`[data-idx="${idx}"]`).classList.add('selected');
    
    // 短暂延迟后下一题
    setTimeout(() => {
        currentStep++;
        renderQuestion(currentStep);
    }, 300);
}

function showLoading() {
    document.getElementById('flow').innerHTML = `
        <div class="loading">
            ${currentLang === 'zh' ? '正在分析...' : 'Analyzing...'}
        </div>
    `;
}

// 结果生成
function showResult() {
    const container = document.getElementById('flow');
    
    if (flowType === 'gift') {
        container.innerHTML = generateGiftResult();
    } else if (flowType === 'mood') {
        container.innerHTML = generateMoodResult();
    }
}

// 送礼结果（规则引擎）
function generateGiftResult() {
    const relation = answers['relation'];
    const closeness = answers['closeness'];
    const occasion = answers['occasion'];
    const hint = answers['hint'];
    const budget = answers['budget'];
    const personality = answers['personality'];
    
    // 根据回答组合生成3个推荐
    const picks = computeGiftPicks(relation, budget, personality, occasion, hint);
    
    return `
        <div class="result-card">
            <h3>${currentLang === 'zh' ? '🎁 为你精选' : '🎁 Top 3 Picks'}</h3>
            ${picks.map((pick, i) => `
                <div class="result-item">
                    <h4>${i + 1}. ${pick.name}</h4>
                    <p>${pick.desc}</p>
                    <div class="why">${pick.why}</div>
                </div>
            `).join('')}
            <div class="result-actions">
                <button class="btn-secondary" onclick="restart()">
                    ${currentLang === 'zh' ? '重新诊断' : 'Start Over'}
                </button>
            </div>
        </div>
    `;
}

function computeGiftPicks(relation, budget, personality, occasion, hint) {
    const isEn = currentLang === 'en';
    
    // 基础推荐库（简化版V0.1）
    const lib = {
        zh: {
            low: [
                { name: '定制手写卡片+小盆栽', desc: '亲手写一段话，搭配一盆小绿植', why: '低成本但显心意，适合日常场景' },
                { name: '品牌护手霜/润唇膏', desc: '实用且精致，男女通用', why: '天天会用到，每次用都想到你' },
                { name: '创意手机支架/数据线', desc: '桌面小物，提升日常幸福感', why: '实用主义者的最爱' }
            ],
            mid: [
                { name: '设计师品牌香薰蜡烛', desc: '提升居家氛围，送礼显品味', why: '浪漫感性人格的最佳匹配' },
                { name: '降噪耳机/蓝牙音箱', desc: '科技控刚需，使用频率极高', why: '每天使用=每天想到送礼人' },
                { name: '精品咖啡礼盒/茶具套装', desc: '有仪式感的日常享受', why: '注重体验的人会喜欢' }
            ],
            high: [
                { name: '设计师首饰/腕表', desc: '可长期佩戴的经典单品', why: '高预算下最优选择，保值+心意' },
                { name: '高端护肤品套装', desc: '实用+奢华，对方日常受益', why: '实用主义的终极版本' },
                { name: '短途旅行/体验套餐', desc: '一次难忘的经历比物质更珍贵', why: '体验型人格的首选，记忆持久' }
            ]
        },
        en: {
            low: [
                { name: 'Custom card + small plant', desc: 'Handwritten note with a cute succulent', why: 'Low cost, high thoughtfulness score' },
                { name: 'Quality hand cream / lip balm', desc: 'Practical and refined, unisex', why: 'Used daily = remembered daily' },
                { name: 'Creative desk accessory', desc: 'Phone stand, cable organizer, etc.', why: 'Practical people love useful gifts' }
            ],
            mid: [
                { name: 'Designer scented candle', desc: 'Elevates home atmosphere', why: 'Romantic types love sensory gifts' },
                { name: 'Noise-canceling earbuds', desc: 'Tech essential with daily use', why: 'High-frequency use = high remembrance' },
                { name: 'Artisan coffee / tea set', desc: 'Ritualistic daily pleasure', why: 'Experience seekers appreciate this' }
            ],
            high: [
                { name: 'Designer jewelry / watch', desc: 'Timeless piece they can wear daily', why: 'Best value retention + sentiment' },
                { name: 'Premium skincare set', desc: 'Luxury meets practicality', why: 'Practical luxury at its finest' },
                { name: 'Weekend getaway experience', desc: 'Memories last longer than objects', why: 'Experience types prefer this' }
            ]
        }
    };
    
    const lang = isEn ? 'en' : 'zh';
    const tier = budget <= 1 ? 'low' : (budget <= 2 ? 'mid' : 'high');
    const pool = lib[lang][tier];
    
    // 根据personality微调顺序
    let ordered = [...pool];
    if (personality === 1) { // 浪漫感性
        // 香薰/体验放第一
        ordered = [pool[1], pool[0], pool[2]];
    } else if (personality === 2) { // 科技控
        ordered = [pool[2], pool[0], pool[1]];
    }
    
    // 根据hint调整
    if (hint === 0 || hint === 1) {
        // 如果提过具体东西或模糊需求，加一个提示
        ordered[0].why += isEn ? ' (Based on hints they gave)' : '（基于TA曾提过的需求）';
    }
    
    return ordered;
}

// 情绪急救结果
function generateMoodResult() {
    const current = answers['current'];
    const trigger = answers['trigger'];
    const duration = answers['duration'];
    const severity = answers['severity'];
    const support = answers['support'];
    
    const isEn = currentLang === 'en';
    
    // 分级方案
    const tiers = {
        zh: {
            immediate: [
                { title: '立刻做的（5分钟内）', items: ['深呼吸4-7-8：吸气4秒→憋7秒→呼8秒', '冷水洗脸或冲手腕', '离开当前环境，走几步'] },
                { title: '今天做的', items: ['写下3件具体的小事，哪怕是"喝了杯好喝的咖啡"', '给一个信任的人发一条简短的消息', '做一件平时让你开心的小事，哪怕只有5分钟'] },
                { title: '本周关注的', items: ['每天固定时间记录情绪日记', '减少1个压力源（推掉一件不重要的承诺）', '如果持续超过2周，考虑预约心理咨询'] }
            ]
        },
        en: {
            immediate: [
                { title: 'Do right now (5 min)', items: ['4-7-8 breathing: Inhale 4s → Hold 7s → Exhale 8s', 'Splash cold water on face or wrists', 'Step away from current environment'] },
                { title: 'Do today', items: ['Write down 3 small things, even "had good coffee"', 'Send a brief message to someone you trust', 'Do one small thing that usually makes you happy'] },
                { title: 'This week', items: ['Journal emotions at a fixed time daily', 'Eliminate 1 stressor (cancel one non-essential commitment)', 'If it persists over 2 weeks, consider counseling'] }
            ]
        }
    };
    
    const data = tiers[isEn ? 'en' : 'zh'];
    
    // 根据严重程度调整
    let warning = '';
    if (severity >= 3 || (duration >= 2 && severity >= 2)) {
        warning = isEn 
            ? '⚠️ Your symptoms suggest you may benefit from professional support. Consider reaching out to a counselor or therapist.'
            : '⚠️ 你的症状表明可能需要专业支持。建议考虑预约心理咨询师或医生。';
    }
    
    return `
        <div class="result-card">
            <h3>${isEn ? '🧘 Your Mood Rescue Plan' : '🧘 你的情绪急救方案'}</h3>
            ${warning ? `<p style="color:#dc2626; margin-bottom:16px;">${warning}</p>` : ''}
            ${data.immediate.map(tier => `
                <div class="result-item">
                    <h4>${tier.title}</h4>
                    ${tier.items.map(item => `<p>• ${item}</p>`).join('')}
                </div>
            `).join('')}
            <div class="result-actions">
                <button class="btn-secondary" onclick="restart()">
                    ${isEn ? 'Start Over' : '重新诊断'}
                </button>
            </div>
        </div>
    `;
}

function restart() {
    currentStep = 0;
    answers = {};
    renderQuestion(0);
}

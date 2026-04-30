let currentLang = 'zh';
let chatType = '';
let answers = {};
let messages = [];
let isTyping = false;
let sessionCount = parseInt(localStorage.getItem('lingyao_sessions') || '0');
let isUnlocked = localStorage.getItem('lingyao_unlocked') === 'true';

// Language toggle
document.addEventListener('DOMContentLoaded', () => {
    const langBtn = document.getElementById('langBtn');
    if (langBtn) {
        langBtn.addEventListener('click', toggleLang);
    }
});

function toggleLang() {
    currentLang = currentLang === 'zh' ? 'en' : 'zh';
    document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-zh][data-en]').forEach(el => {
        el.textContent = currentLang === 'zh' ? el.dataset.zh : el.dataset.en;
    });
}

// Init chat page
function initChat(type) {
    chatType = type;
    answers = {};
    messages = [];
    isTyping = false;

    const chat = document.getElementById('chat');
    chat.innerHTML = '';

    // Check free limit
    if (!isUnlocked && sessionCount >= 3) {
        showPaywall();
        return;
    }

    // Opening message
    const opening = type === 'gift' 
        ? (currentLang === 'zh' ? '嗨！我是GiftGenie，帮你找到最合适的礼物。我们先聊聊？' : 'Hey! I\'m GiftGenie. Let\'s figure out the perfect gift together.')
        : (currentLang === 'zh' ? '嗨，我是MoodRescue。你现在感觉怎么样？' : 'Hey, I\'m MoodRescue. How are you feeling right now?');

    addMessage('ai', opening);

    // Start first question after short delay
    setTimeout(() => {
        askQuestion();
    }, 600);
}

function showPaywall() {
    const chat = document.getElementById('chat');
    const msg = currentLang === 'zh'
        ? '本月免费次数已用完。解锁无限次使用，一次性付费 $2.99。'
        : 'Free sessions used this month. Unlock unlimited use for a one-time $2.99.';
    addMessage('ai', msg);

    document.getElementById('input-area').classList.remove('hidden');
    const replies = document.getElementById('quickReplies');
    replies.innerHTML = `
        <button class="reply-btn primary" onclick="unlock()">${currentLang === 'zh' ? '立即解锁 $2.99' : 'Unlock $2.99'}</button>
        <button class="reply-btn" onclick="location.href='/'">${currentLang === 'zh' ? '返回首页' : 'Go Back'}</button>
    `;
    document.getElementById('typing').classList.add('hidden');
}

function unlock() {
    // For demo: simulate unlock
    localStorage.setItem('lingyao_unlocked', 'true');
    isUnlocked = true;
    addMessage('ai', currentLang === 'zh' ? '已解锁！继续聊天吧。' : 'Unlocked! Continue chatting.');
    askQuestion();
}

function addMessage(sender, text, isHTML = false) {
    const chat = document.getElementById('chat');
    const div = document.createElement('div');
    div.className = `message ${sender}`;

    if (sender === 'ai' && !isHTML) {
        // Typing effect for AI
        div.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
        chat.appendChild(div);
        chat.scrollTop = chat.scrollHeight;

        setTimeout(() => {
            if (isHTML) {
                div.innerHTML = text;
            } else {
                div.textContent = text;
            }
            chat.scrollTop = chat.scrollHeight;
        }, 400 + text.length * 15);
    } else {
        if (isHTML) {
            div.innerHTML = text;
        } else {
            div.textContent = text;
        }
        chat.appendChild(div);
        chat.scrollTop = chat.scrollHeight;
    }
}

function showTyping() {
    document.getElementById('input-area').classList.remove('hidden');
    document.getElementById('typing').classList.remove('hidden');
    document.getElementById('quickReplies').innerHTML = '';
    isTyping = true;
}

function hideTyping() {
    document.getElementById('typing').classList.add('hidden');
    isTyping = false;
}

function showQuickReplies(options, onSelect) {
    const replies = document.getElementById('quickReplies');
    replies.innerHTML = '';

    options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'reply-btn';
        btn.textContent = opt;
        btn.onclick = () => {
            addMessage('user', opt);
            hideTyping();
            onSelect(opt);
        };
        replies.appendChild(btn);
    });
}

async function askQuestion() {
    showTyping();

    try {
        const res = await fetch(`/api/${chatType}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type: chatType,
                messages: messages,
                answers: answers
            })
        });

        const data = await res.json();

        if (data.error) {
            throw new Error(data.error);
        }

        hideTyping();

        // Parse AI reply to extract question and options
        const reply = data.reply;
        messages.push({ role: 'assistant', content: reply });

        // Simple parsing: look for numbered or bulleted options
        const lines = reply.split('\n').filter(l => l.trim());
        const questionLines = [];
        const optionLines = [];

        let foundOptions = false;
        for (const line of lines) {
            const trimmed = line.trim();
            if (/^\d+[\.\)]\s/.test(trimmed) || /^[-•]\s/.test(trimmed) || /^[A-D][\.\)]\s/.test(trimmed)) {
                foundOptions = true;
                optionLines.push(trimmed.replace(/^\d+[\.\)]\s*/, '').replace(/^[-•]\s*/, '').replace(/^[A-D][\.\)]\s*/, ''));
            } else if (!foundOptions) {
                questionLines.push(trimmed);
            }
        }

        const questionText = questionLines.join('\n');

        if (optionLines.length > 0 && !data.isFinal) {
            addMessage('ai', questionText);
            showQuickReplies(optionLines, (selected) => {
                answers[questionText.substring(0, 30)] = selected;
                messages.push({ role: 'user', content: selected });
                askQuestion();
            });
        } else {
            // Final recommendation or plain text
            if (data.isFinal) {
                sessionCount++;
                localStorage.setItem('lingyao_sessions', sessionCount.toString());
            }
            addMessage('ai', reply, true); // Allow HTML for formatted results

            if (data.isFinal) {
                document.getElementById('input-area').classList.remove('hidden');
                document.getElementById('quickReplies').innerHTML = `
                    <button class="reply-btn" onclick="initChat('${chatType}')">${currentLang === 'zh' ? '再来一次' : 'Try Again'}</button>
                    <button class="reply-btn" onclick="location.href='/'">${currentLang === 'zh' ? '返回首页' : 'Home'}</button>
                `;
                document.getElementById('typing').classList.add('hidden');
            }
        }

    } catch (err) {
        hideTyping();
        console.error('Chat error:', err);

        // Fallback to local static questions
        fallbackQuestions();
    }
}

// Fallback when API fails
function fallbackQuestions() {
    const isEn = currentLang === 'en';

    if (chatType === 'gift') {
        const questions = isEn ? [
            { q: "What is your relationship with this person?", options: ["Lover/Spouse", "Parent", "Friend", "Colleague/Boss", "Child"] },
            { q: "What's the occasion?", options: ["Birthday", "Holiday", "Anniversary", "Thank you/Apology", "Just because"] },
            { q: "Their personality type?", options: ["Practical", "Romantic", "Tech lover", "Experience seeker", "Minimalist"] },
            { q: "Budget range?", options: ["Under $10", "$10-30", "$30-70", "$70+"] }
        ] : [
            { q: "你们是什么关系？", options: ["恋人/配偶", "父母", "朋友", "同事/领导", "孩子"] },
            { q: "送礼场合？", options: ["生日", "节日", "纪念日", "感谢/道歉", "日常惊喜"] },
            { q: "TA的性格？", options: ["实用主义", "浪漫感性", "科技控", "注重体验", "极简主义"] },
            { q: "预算范围？", options: ["￥50以下", "￥50-200", "￥200-500", "￥500+"] }
        ];

        runFallbackFlow(questions, isEn ? 'gift' : '送礼');
    } else {
        const questions = isEn ? [
            { q: "How are you feeling right now?", options: ["Anxious", "Depressed", "Angry", "Exhausted", "Confused"] },
            { q: "What triggered it most?", options: ["Work stress", "Relationship", "Money", "Health", "Uncertainty"] },
            { q: "How long has this lasted?", options: ["Few hours", "1-3 days", "Over a week", "On and off long-term"] },
            { q: "Severity level?", options: ["Can still function", "Affecting but manageable", "Hard to focus", "Can barely function"] }
        ] : [
            { q: "你现在感觉怎样？", options: ["焦虑不安", "低落沮丧", "愤怒烦躁", "疲惫无力", "迷茫困惑"] },
            { q: "最明显的触发点？", options: ["工作压力", "人际关系", "财务问题", "健康担忧", "未来不确定"] },
            { q: "持续多久了？", options: ["几小时", "1-3天", "一周以上", "长期反复"] },
            { q: "严重程度？", options: ["还能正常工作", "有点影响但能应付", "很难集中注意力", "几乎无法做事"] }
        ];

        runFallbackFlow(questions, isEn ? 'mood' : '情绪');
    }
}

function runFallbackFlow(questions, type) {
    let step = 0;

    function ask() {
        if (step >= questions.length) {
            showFallbackResult(type);
            return;
        }

        const q = questions[step];
        addMessage('ai', q.q);
        showQuickReplies(q.options, (selected) => {
            answers[q.q] = selected;
            step++;
            ask();
        });
    }

    ask();
}

function showFallbackResult(type) {
    sessionCount++;
    localStorage.setItem('lingyao_sessions', sessionCount.toString());

    const isEn = currentLang === 'en';

    if (type === 'gift' || type === '送礼') {
        const result = isEn
            ? `<div class="result-card"><h3>🎁 Your Gift Picks</h3><div class="result-item"><h4>1. Custom photo book</h4><p>A personalized photo collection. ~$25</p><div class="why">Because personal memories beat generic gifts every time.</div></div><div class="result-item"><h4>2. Artisan chocolate box</h4><p>High-end chocolates from a local maker. ~$30</p><div class="why">Food gifts are universally loved and show you care about quality.</div></div><div class="result-item"><h4>3. Experience voucher</h4><p>Cooking class, wine tasting, or spa day. ~$50+</p><div class="why">Experiences create lasting memories, not clutter.</div></div></div>`
            : `<div class="result-card"><h3>🎁 为你精选</h3><div class="result-item"><h4>1. 定制相册</h4><p>把你们的照片做成实体相册。约￥180</p><div class="why">个性化礼物永远比通用清单更有温度。</div></div><div class="result-item"><h4>2. 手工巧克力礼盒</h4><p>本地精品店的手工巧克力。约￥200</p><div class="why">美食礼物人人爱，而且显品味。</div></div><div class="result-item"><h4>3. 体验券</h4><p>烘焙课、品酒、SPA等。约￥350+</p><div class="why">经历比物品留下更深的记忆。</div></div></div>`;

        addMessage('ai', result, true);
    } else {
        const result = isEn
            ? `<div class="result-card"><h3>🧘 Your Mood Plan</h3><div class="result-item"><h4>Right now (5 min)</h4><p>• Box breathing: inhale 4s, hold 4s, exhale 4s, repeat 5 times</p><p>• Splash cold water on your wrists</p></div><div class="result-item"><h4>Today</h4><p>• Write down 3 small wins from today</p><p>• Take a 15-minute walk outside, no phone</p></div><div class="result-item"><h4>This week</h4><p>• Set one boundary: say no to one non-essential commitment</p><p>• If feelings persist, consider talking to someone you trust</p></div></div>`
            : `<div class="result-card"><h3>🧘 你的情绪急救方案</h3><div class="result-item"><h4>立刻做（5分钟）</h4><p>• 盒式呼吸：吸气4秒→憋4秒→呼气4秒，重复5次</p><p>• 冷水冲手腕</p></div><div class="result-item"><h4>今天做</h4><p>• 写下今天3件小成就</p><p>• 不带手机出门走15分钟</p></div><div class="result-item"><h4>本周关注</h4><p>• 设一个边界：推掉一件非必要的事</p><p>• 如果持续，考虑找信任的人聊聊</p></div></div>`;

        addMessage('ai', result, true);
    }

    document.getElementById('input-area').classList.remove('hidden');
    document.getElementById('quickReplies').innerHTML = `
        <button class="reply-btn" onclick="initChat('${chatType}')">${isEn ? 'Try Again' : '再来一次'}</button>
        <button class="reply-btn" onclick="location.href='/'">${isEn ? 'Home' : '返回首页'}</button>
    `;
    document.getElementById('typing').classList.add('hidden');
}

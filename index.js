const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const bodyParser = require('body-parser');
const app = express();

app.use(bodyParser.urlencoded({ extended: true }));

// --- SUPABASE CONFIG ---
const supabaseUrl = 'https://fxcwexurpsledagwnlpi.supabase.co'; 
const supabaseKey = 'sb_publishable_T6COq7o36P16YZili_w_Fg_ORfG7E-W'; 
const supabase = createClient(supabaseUrl, supabaseKey);

const style = `<style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap');
    body { font-family: 'Poppins', sans-serif; background: #0f172a; color: white; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; }
    .card { background: #1e293b; padding: 25px; border-radius: 20px; width: 320px; text-align: center; border: 1px solid #334155; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
    h2 { color: #38bdf8; margin-bottom: 20px; }
    .balance-box { background:#0f172a; padding:15px; border-radius:15px; margin-bottom:20px; border:1px solid #38bdf8 }
    input, select { width: 100%; padding: 12px; margin-bottom: 12px; border-radius: 8px; border: 1px solid #334155; background: #0f172a; color: white; box-sizing: border-box; }
    .btn { width: 100%; padding: 12px; border: none; border-radius: 8px; font-weight: bold; cursor: pointer; transition: 0.3s; margin-top: 10px; }
    .btn-ad { background: #22c55e; color: white; }
    .btn-withdraw { background: #f59e0b; color: white; }
    .btn-logout { background: #ef4444; color: white; }
    a { color: #38bdf8; text-decoration: none; font-size: 14px; }
</style>`;

// --- ROUTES ---
app.get('/', (req, res) => res.send(style + `<div class="card"><h2>Login</h2><form action="/auth" method="POST"><input name="phone" placeholder="Phone Number" required><input name="password" type="password" placeholder="Password" required><button class="btn btn-ad">Login</button></form><a href="/signup">Create Account</a></div>`));

app.get('/signup', (req, res) => res.send(style + `<div class="card"><h2>Register</h2><form action="/register" method="POST"><input name="name" placeholder="Full Name" required><input name="phone" placeholder="Phone Number" required><input name="password" type="password" placeholder="Password" required><button class="btn btn-ad">Sign Up</button></form><a href="/">Back to Login</a></div>`));

app.post('/register', async (req, res) => {
    const { name, phone, password } = req.body;
    await supabase.from('users').insert([{ name, phone, password, balance: 100 }]);
    res.send(style + `<div class="card"><h2>✅ Success</h2><a href="/">Login Now</a></div>`);
});

app.post('/auth', async (req, res) => {
    const { phone, password } = req.body;
    const { data } = await supabase.from('users').select('*').eq('phone', phone).eq('password', password).single();
    if (data) {
        res.send(style + `
            <div class="card">
                <h2>Hi, ${data.name}!</h2>
                <div class="balance-box">
                    <p>Current Balance</p>
                    <h1>Rs. ${data.balance}</h1>
                </div>
                
                <form action="/watch-ad" method="POST">
                    <input type="hidden" name="phone" value="${data.phone}">
                    <button class="btn btn-ad">📺 Watch Ad (+Rs. 10)</button>
                </form>

                <form action="/withdraw-page" method="POST">
                    <input type="hidden" name="phone" value="${data.phone}">
                    <button class="btn btn-withdraw">💸 Withdraw Money</button>
                </form>

                <button class="btn btn-logout" onclick="window.location='/'">Logout</button>
            </div>
        `);
    } else {
        res.send("Invalid Login. <a href='/'>Try again</a>");
    }
});

// WATCH AD LOGIC
app.post('/watch-ad', async (req, res) => {
    const { phone } = req.body;
    const { data } = await supabase.from('users').select('balance').eq('phone', phone).single();
    const newBalance = data.balance + 10;
    await supabase.from('users').update({ balance: newBalance }).eq('phone', phone);
    res.send(style + `<div class="card"><h2>💰 Ad Reward</h2><p>Rs. 10 added to your account!</p><form action="/auth" method="POST"><input type="hidden" name="phone" value="${phone}"><input type="hidden" name="password" value="AUTO"><p>Click below to refresh</p><button class="btn btn-ad">Back to Dashboard</button></form></div>`);
});

// WITHDRAW PAGE
app.post('/withdraw-page', (req, res) => {
    const { phone } = req.body;
    res.send(style + `
        <div class="card">
            <h2>Withdraw</h2>
            <form action="/process-withdraw" method="POST">
                <input type="hidden" name="phone" value="${phone}">
                <select name="method">
                    <option>EasyPaisa</option>
                    <option>JazzCash</option>
                </select>
                <input name="account" placeholder="Account Number" required>
                <input name="amount" type="number" placeholder="Amount" required>
                <button class="btn btn-withdraw">Submit Request</button>
            </form>
            <a href="/">Cancel</a>
        </div>
    `);
});

app.post('/process-withdraw', async (req, res) => {
    const { phone, amount } = req.body;
    const { data } = await supabase.from('users').select('balance').eq('phone', phone).single();
    
    if (data.balance >= amount) {
        const newBalance = data.balance - amount;
        await supabase.from('users').update({ balance: newBalance }).eq('phone', phone);
        res.send(style + `<div class="card"><h2>✅ Sent!</h2><p>Withdraw request for Rs. ${amount} sent successfully.</p><a href="/">Back</a></div>`);
    } else {
        res.send(style + `<div class="card"><h2>❌ Error</h2><p>Insufficient Balance!</p><a href="/">Back</a></div>`);
    }
});

app.listen(3000, () => console.log("🚀 Earning App Live!"));


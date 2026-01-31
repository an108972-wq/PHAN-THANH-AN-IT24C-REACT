/* APP.JS - FINAL PRO VERSION
   - Full tính năng: Create, Edit, Delete (Confirm), Filter, Search.
   - Database: JSON file (Tự động tạo/sửa lỗi).
*/

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DB_FILE = path.join(__dirname, 'database.json');

// --- 1. DATABASE ENGINE (NODEJS) ---
const initDB = () => {
    const data = [
        { id: 1, text: "Go to supermarket", status: "todo" },
        { id: 2, text: "Do my homework", status: "done" }
    ];
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    return data;
};

const getTodos = () => {
    if (!fs.existsSync(DB_FILE)) return initDB();
    try {
        const data = fs.readFileSync(DB_FILE, 'utf8');
        return data ? JSON.parse(data) : initDB();
    } catch (e) { return initDB(); }
};

const saveTodos = (data) => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));

// --- 2. SERVER API (NODEJS) ---
const server = http.createServer((req, res) => {
    // CORS Header
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

    const jsonResponse = (data, code = 200) => {
        res.writeHead(code, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(data));
    };

    const readBody = (callback) => {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            try { callback(JSON.parse(body)); } catch (e) { callback({}); }
        });
    };

    // API Routes
    if (req.url === '/api/todos' && req.method === 'GET') {
        return jsonResponse(getTodos());
    }

    if (req.url === '/api/todos' && req.method === 'POST') {
        readBody((data) => {
            const todos = getTodos();
            const newTodo = { id: Date.now(), text: data.text || "No content", status: 'todo' };
            todos.push(newTodo);
            saveTodos(todos);
            return jsonResponse(newTodo);
        });
        return;
    }

    if (req.url.startsWith('/api/todos/') && req.method === 'DELETE') {
        const id = parseInt(req.url.split('/').pop());
        const todos = getTodos().filter(t => t.id !== id);
        saveTodos(todos);
        return jsonResponse({ success: true });
    }

    if (req.url.startsWith('/api/todos/') && req.method === 'PUT') {
        const id = parseInt(req.url.split('/').pop());
        readBody((data) => {
            let todos = getTodos();
            // Cập nhật text hoặc status tùy dữ liệu gửi lên
            todos = todos.map(t => t.id === id ? { ...t, ...data } : t);
            saveTodos(todos);
            return jsonResponse({ success: true });
        });
        return;
    }

    // Serve Frontend
    if (req.url === '/' || req.url === '/index.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(htmlTemplate);
        return;
    }
    
    res.writeHead(404); res.end('Not Found');
});

// --- 3. FRONTEND (REACT + CSS) ---
const htmlTemplate = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Todo App Complete</title>
    <script crossorigin src="https://unpkg.com/react@17/umd/react.development.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@17/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700;900&display=swap" rel="stylesheet">
    
    <style>
        * { box-sizing: border-box; }
        body {
            background-color: #666; font-family: 'Roboto', sans-serif;
            display: flex; justify-content: center; align-items: center;
            min-height: 100vh; margin: 0;
        }
        .container {
            background: white; width: 500px; padding: 40px;
            border-radius: 8px; box-shadow: 0 4px 20px rgba(0,0,0,0.2);
        }
        h1 {
            text-align: center; color: #ff5c5c; font-size: 32px; font-weight: 800;
            letter-spacing: 2px; margin: 0 0 30px 0; text-transform: uppercase;
        }
        /* Buttons & Inputs */
        .btn { border: none; border-radius: 4px; cursor: pointer; font-weight: 500; font-size: 15px; transition: 0.2s; }
        .btn-blue { background: #1e88e5; color: white; }
        .btn-blue:hover { background: #1565c0; }
        .btn-red { background: #e53935; color: white; }
        .btn-red:hover { background: #c62828; }
        .btn-gray { background: #f5f5f5; color: #333; }
        .btn-gray:hover { background: #e0e0e0; }
        
        .input-group { display: flex; gap: 15px; margin-bottom: 25px; }
        .main-input {
            flex: 1; padding: 12px 15px; border: 1px solid #e0e0e0;
            border-radius: 4px; font-size: 16px; outline: none;
        }
        .btn-create { padding: 0 30px; font-size: 16px; }

        .filters { display: flex; gap: 15px; margin-bottom: 25px; }
        .filter-btn {
            flex: 1; padding: 10px; background: white; border: 1px solid #e0e0e0;
            border-radius: 4px; cursor: pointer;
        }
        .filter-btn.active { border-color: #4caf50; color: #4caf50; font-weight: 600; }

        /* List Items */
        .list { display: flex; flex-direction: column; gap: 15px; }
        .item {
            display: flex; justify-content: space-between; align-items: center;
            padding: 15px; border: 1px solid #e0e0e0; border-radius: 4px; background: white;
        }
        .item.selected { border: 1px solid #1e88e5; }
        .text { font-size: 16px; flex: 1; cursor: pointer; padding-right: 10px; }
        .text.done { text-decoration: line-through; color: #999; font-style: italic; }
        
        .actions { display: flex; gap: 10px; }
        .btn-icon {
            width: 42px; height: 42px; display: flex; align-items: center; justify-content: center;
            font-size: 16px; color: white; border-radius: 4px;
        }

        /* --- MODAL STYLES --- */
        .modal-overlay {
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0, 0, 0, 0.5); display: flex;
            justify-content: center; align-items: center; z-index: 1000;
        }
        .modal-box {
            background: white; width: 450px; padding: 30px; border-radius: 8px;
            box-shadow: 0 10px 25px rgba(0,0,0,0.2); animation: popIn 0.2s ease-out;
        }
        .modal-title { margin: 0 0 20px 0; font-size: 22px; font-weight: 700; color: #000; }
        .modal-desc { margin-bottom: 25px; font-size: 16px; color: #333; line-height: 1.5; }
        .modal-input {
            width: 100%; padding: 12px 15px; border: 1px solid #ccc;
            border-radius: 4px; font-size: 16px; outline: none; margin-bottom: 5px;
        }
        .modal-input.error { border-color: #ff5c5c; }
        .error-msg { color: #ff5c5c; font-size: 14px; margin-bottom: 15px; display: block; height: 20px; }
        
        .modal-actions { display: flex; gap: 15px; margin-top: 10px; }
        .btn-modal { padding: 10px 25px; font-size: 16px; min-width: 100px; }

        @keyframes popIn { from { transform: scale(0.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    </style>
</head>
<body>
    <div id="root"></div>

    <script type="text/babel">
        const { useState, useEffect } = React;

        function App() {
            // Data State
            const [todos, setTodos] = useState([]);
            const [searchKey, setSearchKey] = useState("");
            const [filter, setFilter] = useState("All");
            
            // Modal State
            // modalType: 'create' | 'edit' | 'delete' | null
            const [modalType, setModalType] = useState(null); 
            const [selectedTodo, setSelectedTodo] = useState(null); // Lưu todo đang được chọn để sửa/xóa
            const [inputText, setInputText] = useState(""); // Lưu text trong input modal
            const [isError, setIsError] = useState(false);

            // Load Data
            useEffect(() => {
                fetch('/api/todos').then(res => res.json()).then(setTodos);
            }, []);

            // --- HANDLERS MỞ MODAL ---
            
            // 1. Mở Modal Create
            const openCreateModal = () => {
                setModalType('create');
                setInputText("");
                setIsError(false);
            };

            // 2. Mở Modal Edit
            const openEditModal = (todo) => {
                setModalType('edit');
                setSelectedTodo(todo);
                setInputText(todo.text);
                setIsError(false);
            };

            // 3. Mở Modal Delete
            const openDeleteModal = (todo) => {
                setModalType('delete');
                setSelectedTodo(todo);
            };

            // --- HANDLERS XỬ LÝ API ---

            // Tạo mới
            const handleCreate = () => {
                if (!inputText.trim()) { setIsError(true); return; }
                fetch('/api/todos', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ text: inputText })
                }).then(res => res.json()).then(newTodo => {
                    setTodos([...todos, newTodo]);
                    setModalType(null);
                });
            };

            // Lưu sau khi sửa (Save)
            const handleUpdate = () => {
                if (!inputText.trim()) { setIsError(true); return; }
                fetch(\`/api/todos/\${selectedTodo.id}\`, {
                    method: 'PUT',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ text: inputText })
                }).then(() => {
                    setTodos(todos.map(t => t.id === selectedTodo.id ? {...t, text: inputText} : t));
                    setModalType(null);
                });
            };

            // Xác nhận xóa (Delete Confirm)
            const handleConfirmDelete = () => {
                fetch(\`/api/todos/\${selectedTodo.id}\`, { method: 'DELETE' })
                .then(() => {
                    setTodos(todos.filter(t => t.id !== selectedTodo.id));
                    setModalType(null);
                });
            };

            // Toggle Status (Click vào text hoặc item)
            const toggleStatus = (todo) => {
                const newStatus = todo.status === 'done' ? 'todo' : 'done';
                fetch(\`/api/todos/\${todo.id}\`, {
                    method: 'PUT',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ status: newStatus })
                }).then(() => {
                    setTodos(todos.map(t => t.id === todo.id ? {...t, status: newStatus} : t));
                });
            };

            // --- RENDER HELPERS ---
            const filteredTodos = todos.filter(t => {
                if (filter === 'Done' && t.status !== 'done') return false;
                if (filter === 'In-progress' && t.status !== 'todo') return false;
                if (searchKey && !t.text.toLowerCase().includes(searchKey.toLowerCase())) return false;
                return true;
            });

            const closeBtn = <button className="btn btn-gray btn-modal" onClick={() => setModalType(null)}>Close</button>;

            return (
                <div className="wrapper">
                    {/* MAIN SCREEN */}
                    <div className="container">
                        <h1>TODO</h1>
                        <div className="input-group">
                            <input className="main-input" type="text" placeholder="Input search key" 
                                value={searchKey} onChange={e => setSearchKey(e.target.value)} />
                            <button className="btn btn-blue btn-create" onClick={openCreateModal}>Create</button>
                        </div>

                        <div className="filters">
                            {['All', 'Done', 'In-progress'].map(f => (
                                <button key={f} className={\`filter-btn \${filter === f ? 'active' : ''}\`} 
                                    onClick={() => setFilter(f)}>{f}</button>
                            ))}
                        </div>

                        <div className="list">
                            {filteredTodos.map(todo => (
                                <div key={todo.id} className="item" onClick={() => toggleStatus(todo)}>
                                    <span className={\`text \${todo.status === 'done' ? 'done' : ''}\`}>{todo.text}</span>
                                    <div className="actions">
                                        <button className="btn btn-red btn-icon" onClick={(e) => { e.stopPropagation(); openDeleteModal(todo); }}>
                                            <i className="fas fa-trash-alt"></i>
                                        </button>
                                        <button className="btn btn-blue btn-icon" onClick={(e) => { e.stopPropagation(); openEditModal(todo); }}>
                                            <i className="fas fa-pen"></i>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* --- MODAL CREATE --- */}
                    {modalType === 'create' && (
                        <div className="modal-overlay">
                            <div className="modal-box">
                                <h3 className="modal-title">Create new todo</h3>
                                <input type="text" autoFocus className={\`modal-input \${isError?'error':''}\`}
                                    placeholder="Enter todo..." value={inputText}
                                    onChange={e => { setInputText(e.target.value); setIsError(false); }}
                                    onKeyDown={e => e.key === 'Enter' && handleCreate()} />
                                <span className="error-msg">{isError ? "Please enter todo name!!" : ""}</span>
                                <div className="modal-actions">
                                    <button className="btn btn-blue btn-modal" onClick={handleCreate}>Create</button>
                                    {closeBtn}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* --- MODAL EDIT --- */}
                    {modalType === 'edit' && (
                        <div className="modal-overlay">
                            <div className="modal-box">
                                <h3 className="modal-title">Update todo</h3>
                                <input type="text" autoFocus className={\`modal-input \${isError?'error':''}\`}
                                    value={inputText}
                                    onChange={e => { setInputText(e.target.value); setIsError(false); }}
                                    onKeyDown={e => e.key === 'Enter' && handleUpdate()} />
                                <span className="error-msg">{isError ? "Please enter todo name!!" : ""}</span>
                                <div className="modal-actions">
                                    <button className="btn btn-blue btn-modal" onClick={handleUpdate}>Save</button>
                                    {closeBtn}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* --- MODAL DELETE CONFIRM --- */}
                    {modalType === 'delete' && (
                        <div className="modal-overlay">
                            <div className="modal-box">
                                <h3 className="modal-title">Delete this todo</h3>
                                <p className="modal-desc">
                                    Are you sure you want to delete this todo?<br/>
                                    This action cannot be undone.
                                </p>
                                <div className="modal-actions">
                                    <button className="btn btn-red btn-modal" onClick={handleConfirmDelete}>Delete</button>
                                    <button className="btn btn-gray btn-modal" onClick={() => setModalType(null)}>Cancel</button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            );
        }

        ReactDOM.render(<App />, document.getElementById('root'));
    </script>
</body>
</html>
`;

server.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
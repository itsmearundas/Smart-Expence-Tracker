import Home from './Home.jsx';
import ExpenseTracker from './ExpenseTracker.jsx';

function App() {
  return window.location.pathname === '/expenses' ? <ExpenseTracker /> : <Home />;
}

export default App;

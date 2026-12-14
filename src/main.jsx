import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { ToastNotification } from './components/ui';
import 'react-toastify/dist/ReactToastify.css';
import store from './store/store';
import { setAuthHandlers } from './api/axiosInstance';
import { sessionExpired, tokensRefreshed } from './features/adminAuth/adminAuthSlice';
import App from './App';
import './styles/main.scss';

setAuthHandlers({
  onTokens: (t) => store.dispatch(tokensRefreshed(t)),
  onLogout: () => store.dispatch(sessionExpired()),
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
        <ToastNotification />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);

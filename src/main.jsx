import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MantineProvider defaultColorScheme="dark" theme={{ primaryColor: 'brand', colors: { brand: ['#fffbd0', '#fff7a3', '#fff27a', '#ffed52', '#ffe82f', '#f4d900', '#d6bd00', '#aa9700', '#7d6f00', '#514800'], yellow: ['#fffbd0', '#fff7a3', '#fff27a', '#ffed52', '#ffe82f', '#f4d900', '#d6bd00', '#aa9700', '#7d6f00', '#514800'] } }}>
      <App />
    </MantineProvider>
  </StrictMode>
);

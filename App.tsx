import './global.css'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import Navigation from './src/navigation'
import AppAlertProvider from './src/components/AppAlert'

export default function App() {
  return (
    <SafeAreaProvider>
      <Navigation />
      <AppAlertProvider />
    </SafeAreaProvider>
  )
}

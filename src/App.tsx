import { Editor } from './components/Editor'
import { PrompterScreen } from './components/PrompterScreen'
import { RecorderScreen } from './components/RecorderScreen'
import { ScriptList } from './components/ScriptList'
import { ToastProvider } from './components/ui'
import { useHashRoute } from './hooks/useHashRoute'

export default function App() {
  const { route, navigate, goBack } = useHashRoute()

  let screen
  switch (route.name) {
    case 'edit':
      screen = <Editor key={route.id} id={route.id} navigate={navigate} onBack={goBack} />
      break
    case 'prompter':
      screen = <PrompterScreen key={route.id} id={route.id} onBack={goBack} />
      break
    case 'record':
      screen = <RecorderScreen key={route.id} id={route.id} onBack={goBack} />
      break
    default:
      screen = <ScriptList navigate={navigate} />
  }

  return <ToastProvider>{screen}</ToastProvider>
}

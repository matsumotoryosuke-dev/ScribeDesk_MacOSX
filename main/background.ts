import path from 'path'
import { app, ipcMain, BrowserWindow } from 'electron'
import serve from 'electron-serve'
import { createWindow } from './helpers'
import { spawn, ChildProcess } from 'child_process'

const isProd = process.env.NODE_ENV === 'production'

if (isProd) {
  serve({ directory: 'app' })
} else {
  app.setPath('userData', `${app.getPath('userData')} (development)`)
}

// Python backend process
let pythonProcess: ChildProcess | null = null

function startPythonBackend() {
  // Skip if backend is managed externally (e.g., by start-dev.sh)
  if (process.env.SCRIBEDESK_EXTERNAL_BACKEND === 'true') {
    console.log('External backend mode - skipping Python startup')
    return
  }

  // Check if backend is already running
  const http = require('http')
  const checkReq = http.get('http://127.0.0.1:8765/health', (res: any) => {
    if (res.statusCode === 200) {
      console.log('Python backend already running, skipping startup')
      return
    }
  })
  checkReq.on('error', () => {
    // Backend not running, start it
    doStartPythonBackend()
  })
  checkReq.setTimeout(1000, () => {
    checkReq.destroy()
    doStartPythonBackend()
  })
}

function doStartPythonBackend() {
  // Correct path to python-backend folder
  const pythonPath = isProd
    ? path.join(process.resourcesPath, 'python-backend')
    : path.join(__dirname, '..', 'python-backend')

  console.log('Starting Python backend from:', pythonPath)

  // Try different Python commands
  const pythonCommands = ['python3', 'python']

  for (const cmd of pythonCommands) {
    try {
      pythonProcess = spawn(cmd, ['main.py'], {
        cwd: pythonPath,
        env: {
          ...process.env,
          PYTHONUNBUFFERED: '1'
        }
      })

      pythonProcess.stdout?.on('data', (data) => {
        console.log(`[Python] ${data}`)
      })

      pythonProcess.stderr?.on('data', (data) => {
        console.error(`[Python Error] ${data}`)
      })

      pythonProcess.on('error', (err) => {
        console.error('Failed to start Python process:', err)
        pythonProcess = null
      })

      pythonProcess.on('exit', (code) => {
        console.log(`Python process exited with code ${code}`)
        pythonProcess = null
      })

      console.log(`Python backend started with ${cmd}`)
      break
    } catch (err) {
      console.log(`Failed to start with ${cmd}, trying next...`)
    }
  }
}

function stopPythonBackend() {
  if (pythonProcess) {
    console.log('Stopping Python backend...')
    pythonProcess.kill('SIGTERM')
    pythonProcess = null
  }
}

; (async () => {
  await app.whenReady()

  // Start Python backend
  startPythonBackend()

  const mainWindow = createWindow('main', {
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  if (isProd) {
    await mainWindow.loadURL('app://./home')
  } else {
    const port = process.argv[2]
    await mainWindow.loadURL(`http://localhost:${port}/home`)
    // Open devtools in a separate window to not block the UI
    // mainWindow.webContents.openDevTools({ mode: 'detach' })
  }
})()

app.on('window-all-closed', () => {
  stopPythonBackend()
  app.quit()
})

app.on('before-quit', () => {
  stopPythonBackend()
})

// IPC handlers
ipcMain.on('message', async (event, arg) => {
  event.reply('message', `${arg} World!`)
})

ipcMain.handle('get-app-path', () => {
  return app.getPath('userData')
})

import os

session_path = r"C:\Users\saran\OneDrive\Desktop\expense\src\contexts\SessionContext.tsx"
with open(session_path, "r", encoding="utf-8") as f:
    content = f.read()

old_block = """  // Manage SyncEngine lifecycle and network changes
  useEffect(() => {
    if (!user) {
        // Automatically sync when online
        if (engine.getState() !== 'PUSHING' && engine.getState() !== 'PULLING') {
          engine.sync();
        }
    }

    const engine = new SyncEngine(user.id);
    setSyncEngine(engine);
    
    const unsubscribeSync = engine.subscribe((state) => {
      setSyncState(state);
    });

    const unsubscribeNet = NetInfo.addEventListener(state => {
      if (state.isConnected && state.isInternetReachable !== false) {
        // Automatically sync when online
        if (engine.getState() !== 'SYNCING' && engine.getState() !== 'PUSHING' && engine.getState() !== 'PULLING') {
          engine.sync();
        }
      }
    });

    // Initial sync on startup
    engine.sync();

    return () => {
      unsubscribeSync();
      unsubscribeNet();
    };
  }, [user]);"""

new_block = """  // Manage SyncEngine lifecycle and network changes
  useEffect(() => {
    if (!user) {
      setSyncEngine(null);
      setSyncState('IDLE');
      return;
    }

    const engine = new SyncEngine(user.id);
    setSyncEngine(engine);

    const unsubscribeNet = NetInfo.addEventListener(state => {
      if (state.isConnected && state.isInternetReachable !== false) {
        if (engine.getState() !== 'SYNCING' && engine.getState() !== 'PUSHING' && engine.getState() !== 'PULLING') {
          engine.sync();
        }
      }
    });

    engine.sync();

    return () => {
      unsubscribeNet();
    };
  }, [user]);"""

content = content.replace(old_block, new_block)
with open(session_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated SessionContext")

sync_path = r"C:\Users\saran\OneDrive\Desktop\expense\src\contexts\SyncContext.tsx"
with open(sync_path, "r", encoding="utf-8") as f:
    content = f.read()

old_sync_block = """    const newEngine = new SyncEngine(userId);
    setEngine(newEngine);

    unsubscribeRef.current = newEngine.subscribe((newState: any) => {
      setState(newState);
    });"""

old_sync_block_2 = """    const newEngine = new SyncEngine(userId);
    setEngine(newEngine);

    unsubscribeRef.current = newEngine.subscribe((newState) => {
      setState(newState);
    });"""

new_sync_block = """    const newEngine = new SyncEngine(userId);
    setEngine(newEngine);

    unsubscribeRef.current = () => {};"""

content = content.replace(old_sync_block, new_sync_block)
content = content.replace(old_sync_block_2, new_sync_block)
with open(sync_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated SyncContext")

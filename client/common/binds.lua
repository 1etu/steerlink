RegisterCommand(Config.command, function()
    openPanel()
end, false)

local toggle = Config.command .. '_toggle'

RegisterCommand(toggle, function()
    setEnabled(not enabled)
end, false)

if Config.toggleKey then
    RegisterKeyMapping(toggle, 'Steerlink: wheel / keyboard', 'keyboard', Config.toggleKey)
end

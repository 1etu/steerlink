fx_version 'cerulean'
game 'gta5'
lua54 'yes'

author 'etu'
description 'A steering wheel and pedal support for FiveM'
version '1.1.0'

shared_script 'config.lua'
client_script 'client/base/varinit.lua'
client_script 'client/base/functions.lua'
client_script 'client/base/actions.lua'
client_script 'client/base/gearbox.lua'
client_script 'client/network/nui.lua'
client_script 'client/network/exports.lua'
client_script 'client/common/binds.lua'
client_script 'client/threads/drive.lua'
client_script 'client/threads/seat.lua'

ui_page 'html/index.html'

files {
    'html/index.html',
    'html/style.css',
    'html/js/*.js',
    'html/img/**/*',
    'html/fonts/*',
}

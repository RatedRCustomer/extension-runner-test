{
  "targets": [
    {
      "target_name": "addon",
      "sources": [ "src/addons/addon.cpp" ],
      "include_dirs": [
              "<!(node -p \"require('node-addon-api').include\")"
            ],
            "dependencies": [
              "<!(node -p \"require('node-addon-api').gyp\")"
            ]
    }
  ]
}

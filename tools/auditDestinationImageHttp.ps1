$paths = @(
  '/images/wiki/destinations/srinagar.jpg','/images/wiki/destinations/shimla.jpg','/images/wiki/destinations/manali.jpg','/images/wiki/destinations/dharamshala.jpg','/images/wiki/destinations/kasol.jpg','/images/wiki/destinations/amritsar.jpg','/images/wiki/destinations/rishikesh.jpg','/images/wiki/destinations/haridwar.jpg','/images/wiki/destinations/nainital.jpg','/images/wiki/destinations/mussoorie.jpg','/images/KedarnathTerra.jpg','/images/wiki/destinations/jimcorbett.jpg','/images/wiki/destinations/lucknow.jpg','/images/wiki/destinations/ayodhya.jpg','/images/wiki/destinations/varanasi.jpg','/images/wiki/destinations/prayagraj.jpg','/images/wiki/destinations/agra.jpg','/images/wiki/destinations/vrindavan.jpg','/images/wiki/destinations/delhi.jpg','/images/wiki/destinations/leh.jpg','/images/wiki/destinations/hyderabad.jpg','/images/wiki/destinations/gaur.jpg','/images/wiki/destinations/hampi.jpg','/images/wiki/destinations/munnar.jpg','/images/wiki/destinations/kochi.jpg','/images/wiki/destinations/chennai.jpg','/images/wiki/destinations/kolkata.jpg','/images/wiki/destinations/jaipur.jpg','/images/wiki/destinations/udaipur.jpg','/images/wiki/destinations/mumbai.jpg','/images/wiki/destinations/guwahati.jpg','/images/wiki/destinations/kaziranga.jpg','/images/wiki/destinations/tawang.jpg','/images/wiki/destinations/shillong.jpg','/images/wiki/destinations/gangtok.jpg','/images/wiki/destinations/kathmandu.jpg','/images/wiki/destinations/bhaktapur.jpg'
)
$origin='https://travel.aheadterra.com'
$working=0
$missing=@()
foreach($path in $paths){
  try {
    $r=Invoke-WebRequest -Uri ($origin+$path) -Method Head -MaximumRedirection 3 -UseBasicParsing
    if($r.StatusCode -eq 200){$working++}else{$missing += [pscustomobject]@{Path=$path;Status=$r.StatusCode}}
  } catch { $missing += [pscustomobject]@{Path=$path;Status=$_.Exception.Response.StatusCode.value__} }
}
[pscustomobject]@{Working=$working;Missing=$missing.Count;MissingPaths=$missing} | ConvertTo-Json -Depth 4

'use strict';
'require view';
'require form';
'require tools.widgets as widgets';

return view.extend({
  render: function() {
    var m, s, o;

    m = new form.Map('kadnode', _('KadNode DNS'),
         _('KadNode is a P2P DNS resolver to resolve domains using the BitTorrent network'));

    s = m.section(form.TypedSection, 'kadnode', _('kadnode instance'));
    s.anonymous = true;

    o = s.option(form.Flag, 'enabled', _('Enabled'), '');
    o.default = '1';
    o.rmempty = false;

    o = s.option(form.DynamicList, 'bob_load_key', _('Secret key for public key links'), '');
    o.datatype = 'file';

    o = s.option(form.DynamicList, 'tls_client_cert', _('Folder of CA certificates'), '');
    o.datatype = 'directory';

    o = s.option(form.DynamicList, 'tls_server_cert', _('Server credentials'), '');
    // o.datatype = 'file'; //FIXME split by comma? '/ect/mynode.crt,/etc/mynode.key'

    o = s.option(form.DynamicList, 'announce', _('Domains to be announced.'),
        _('Only needed in special situations since tls_server_cert and bob_load_key announce automatically its associated domains.'));
    o.datatype = 'hostname';

    o = s.option(form.Value, 'peerfile', _('Peer file'),
        _('Load and store good nodes every 24h and on start/shutdown'));
    o.datatype = 'file';


    o = s.option(form.DynamicList, 'peer', _('Static peers addresses'), '');
    o.datatype = 'hostport';

    o = s.option(form.Value, 'port', _('DHT port'), '');
    o.datatype = 'port';
    o.default = '6881';

    o = s.option(widgets.DeviceSelect, 'ifname', _('Interfaces'), _('DHT Network interface to serve'));
    o.multiple = false;
    o.noaliases = true;

    o = s.option(form.ListValue, 'verbosity', _('Verbosity'), '');
    o.value('quiet', _('Quiet'));
    o.value('verbose', _('Verbose'));
    o.value('debug', _('Debug'));


    o = s.option(form.Value, 'dns_port', _('DNS port'),
        _('Local port to accept forwarded requests.'));
    o.datatype = 'port';
    o.default = '3535';


    o = s.option(form.Flag, 'lpd_disable', _('LPD disable'),
        _('Disable multicast peer discovery on the LAN'));
    o.default = '1';
    o.rmempty = false;

    o = s.option(form.Flag, 'fwd_disable', _('Disable forwarding'),
        _('Disable port forwarding when this router is behind another ' +
            ' router in a private network that supports UPnP/NAT-PMP'));
    o.default = '1';
    o.rmempty = false;

    return m.render();
  },
});
